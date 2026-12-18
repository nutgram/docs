# Nutgram best practices

Rules for building reliable, secure and maintainable Telegram bots with Nutgram 5, each with the reason behind it and a link to the documentation.

## Running modes and state

### Use polling in development, a webhook in production

Polling, the default running mode, needs no public URL: `$bot->run()` in a CLI process fetches updates until stopped. In production use a webhook, where Telegram sends every update to an HTTPS route: it scales with your web server and needs no long-running process. Polling stays an option for small bots run as a service. See https://nutgram.dev/docs/usage/getting_updates.md.

### Configure a persistent cache before using conversations or stored data

The default `ArrayCache` lives in memory. With a webhook every update is a new PHP request, so conversations, inline menus and the values of `setUserData()` and `setGlobalData()` are lost between updates; with polling they are lost on every restart. Pass a PSR-16 cache (Redis, filesystem...) as the `cache` option of `Configuration`. Laravel uses the application cache store; Symfony needs a `nutgram.cache` pool. See https://nutgram.dev/docs/configuration/cache.md.

### Answer webhook requests quickly

Telegram waits for the response to each webhook request, and sends the update again when the request fails. Keep handlers short: move slow work (external APIs, reports, broadcasts) to a queue and message the user when it is done. Handle exceptions (see "Errors and logging"), so that a failing handler does not turn into an error response and a redelivered update.

### Secure the webhook

Telegram sends the `secret_token` given to `setWebhook()` in the `X-Telegram-Bot-Api-Secret-Token` header. Enable safe mode, so requests without it are ignored:

```php
use SergiX44\Nutgram\RunningMode\Webhook;

$bot->setRunningMode(new Webhook(getenv('TELEGRAM_WEBHOOK_SECRET'))->setSafeMode(true));

// Once, at deploy time:
$bot->setWebhook('https://example.com/telegram', secret_token: getenv('TELEGRAM_WEBHOOK_SECRET'));
```

In Laravel keep `safe_mode` enabled in production (the published config enables it when `APP_ENV` is `production`) and set the webhook with `php artisan nutgram:hook:set <url>`, which sends the matching secret. Keep the webhook route out of authentication and CSRF middleware: put it in `routes/api.php`, or, in Laravel 11 and later without that file, in `routes/web.php` with its path excluded from CSRF verification in `bootstrap/app.php` (`$middleware->validateCsrfTokens(except: [...])`).

### Call setup methods at deploy time

`registerMyCommands()` and `setWebhook()` call the Telegram API. With a webhook, the file that registers the handlers runs for every update, so call them from a deploy script or command (`nutgram:register-commands`, `nutgram:hook:set`), not next to the handlers.

## Handlers

### Register every handler before `run()`, in one place

Registering a handler after `run()` throws an exception. Keep the registration in one file or function (Laravel `routes/telegram.php`, Symfony `config/telegram.php`, or a function that receives the bot in plain PHP), so that tests load exactly the handlers that production uses.

### Prefer invokable classes beyond a few lines

Handler classes are resolved through the container, so they receive services in the constructor and keep the routes file readable. A command class implements `Command` (its `description()` is the menu text) and `__invoke()`; add `WithScopes` and `Ephemeral` when needed. See https://nutgram.dev/docs/usage/handlers.md.

### Let patterns parse the input

Declare arguments in the pattern and constrain them, instead of splitting `$bot->message()->text` yourself:

```php
$bot->onCommand('order {id}', ShowOrder::class)->whereNumber('id');
```

A pattern must match a whole line of the text: `onText('hello', ...)` does not run for "hello there" (use `onText('hello.*', ...)`), but runs for a message with "hello" on a line of its own. Patterns are case sensitive unless you call `->insensitive()`, and a parameter matches `.*` unless constrained.

### Know which handler runs

When a specific handler matches (`onCommand`, `onText`, `onCallbackQueryData`, the `*Payload` handlers), the generic handlers for the same update (`onMessage`, `onMessageType`, `onCallbackQuery`...) do not run. For updates that nothing handles, use `fallback()` or `fallbackOn(UpdateType::...)` instead of a generic catch-all that specific handlers silently bypass.

### Always answer callback queries

Telegram shows a loading indicator on a pressed inline button until the bot calls `answerCallbackQuery()`. Call it in every callback query handler, with a `text` when a short notification helps. `InlineMenu` answers for you.

### Keep callback data short

`callback_data` holds at most 64 bytes (`Limits::CALLBACK_DATA_LENGTH`). Store an action and an id (`order:cancel:42`), match them with `onCallbackQueryData('order:cancel:{id}', ...)`, and load the rest from your storage.

## Middleware

### Put shared checks in middleware

Authorization, loading the current user, maintenance switches and logging belong in middleware: global, on a `group()`, or on one handler. Pass what a middleware loads to the handler with `$bot->set('user', $user)` and `$bot->get('user')`.

### Stop the chain explicitly

Middleware continues with `$next($bot)` and stops by returning without calling it. Return as soon as the check fails:

```php
public function __invoke(Nutgram $bot, $next): void
{
    if (! $this->admins->contains($bot->userId())) {
        $bot->sendMessage('This command is for admins only.');
        return;
    }

    $next($bot);
}
```

### Don't use command scopes or `unless()` as access control

A command scope only decides where Telegram lists a command; anyone can still type it. `unless()` only decides whether a handler is registered. Check permissions at runtime, in middleware.

## Conversations and inline menus

### Keep conversation state small and serializable

A conversation is serialized into the cache when a step calls `next()`, and restored for the next update: set properties before calling `next()`, since later changes are lost. Public and protected properties are stored, private ones are not (unless returned by `getSerializableAttributes()`). Store scalars, arrays and ids, not database connections, closures, HTTP clients or other services. To use services, inject them in the constructor into private properties and call `Conversation::refreshOnDeserialize()` once at boot: the conversation is then built again through the container when it is restored. In Symfony, register the bot classes as `shared: false` services. See https://nutgram.dev/docs/usage/conversations.md.

### End every conversation

A conversation stays active until `end()` is called or a specific handler interrupts it. Without `end()`, the next message runs the last step again. End it on success and on cancel. Its `closing()` method runs when it ends with `end()` or a handler interrupts it, not when it expires.

### Validate the input of every step

The user can answer a step with anything: text, a sticker, a press on an old button. Check what arrived (`$bot->isCallbackQuery()`, `$bot->message()?->text`) and ask again instead of assuming the expected type. On a button press, `$bot->message()` is the message that holds the button, not something the user wrote.

### Let users leave a flow

By default a specific handler, such as a `/cancel` command, ends the active conversation and runs. Use `setSkipHandlers(true)` only for steps that must be completed, and then offer a way out (for example a cancel button that the step handles). Mark the generic handlers that must end conversations, such as `onMyChatMember` when the user blocks the bot, with `->willStopConversations()`.

### Expire abandoned flows

The `conversationTtl` option (default 12 hours) is how long an unfinished conversation is kept. A user who comes back later lands in the old step, so lower it for short flows.

### Route inline menu buttons by method

An `InlineMenu` edits a single message as the user navigates. Route buttons with `callback_data: 'value@method'`, handle other input with `orNext('method')`, and call `end()` when done: it deletes the menu message, or leaves a final text if you call `closeMenu('text')` first. `closeMenu()` alone keeps the menu active, so it receives the user's next message instead of your handlers. See https://nutgram.dev/docs/usage/inline_menu.md.

## Calling the Telegram Bot API

### Use named arguments

Methods take the required parameters first and the optional ones after; named arguments keep calls readable and unaffected by the order: `$bot->sendMessage(text: 'Hi', chat_id: $chatId, parse_mode: ParseMode::HTML)`. Use the enums (`ParseMode`, `ChatAction`, `MessageType`...) instead of strings.

### Pass `chat_id` outside of handlers

Inside a handler, methods target the current chat. Queued jobs, scheduled tasks and other code that runs outside a handler have no current update: pass `chat_id` (and `message_thread_id` or `business_connection_id` when needed). To start a conversation from there, call `MyConversation::begin($bot, userId: $userId, chatId: $chatId)`.

### Handle `null` results

Update helpers such as `$bot->message()` return `null` when the update does not contain that object. When an `onApiError()` handler handles an error (its pattern matches, or it has none), the failed API call returns that handler's return value instead of throwing: return nothing from it, since any other value must match the method's return type. An error that no handler handles still throws a `TelegramException`. Use the nullsafe operator (`$bot->message()?->text`) and check the results you depend on.

### Escape text in formatted messages

With `parse_mode`, Telegram parses the text, and a request fails with "can't parse entities" when a user-provided `<` or `&` (HTML), or `_` or `*` (Markdown), is not escaped. Prefer `ParseMode::HTML` and escape interpolated values with `htmlspecialchars()`, or send them without `parse_mode`. `ParseMode::MARKDOWN` is MarkdownV2, which needs many more characters escaped.

### Respect Telegram's limits

Message text holds 4096 characters (`Limits::TEXT_LENGTH`) and captions 1024 (`Limits::CAPTION_LENGTH`): use `sendChunkedMessage()` and the other `sendChunked*()` methods for longer text. Bots download files up to 20 MB and upload up to 50 MB (`Limits::DOWNLOAD`, `Limits::UPLOAD`).

### Don't flood

Telegram rate-limits bots and answers `429 Too Many Requests` with a `retry_after` parameter (`$exception->getParameter('retry_after')`). Send broadcasts with the Bulk Messenger, which waits between messages, or from a queue; throttle progress messages with `withProgress(..., new EverySecond(2))`.

### Reuse file ids

Telegram identifies every file it has stored by a `file_id`. Send a file again by passing its `file_id` instead of uploading it again.

## Errors and logging

### Register an exception handler and an API error handler

Without `onException()`, an exception thrown by a handler is only printed to STDERR in polling mode, and turns the webhook request into an error in webhook mode. Register `onException()` to log the error and tell the user that something went wrong, with typed handlers (`onException(PaymentFailed::class, ...)`) for expected cases. Register `onApiError()` for Telegram errors, with patterns for the expected ones, or map them to exception classes with `registerApiException()` to catch them in your code. A pattern must match the whole error message, such as "Forbidden: bot was blocked by the user", so surround it with `.*`: `onApiError('.*bot was blocked.*', ...)`. See https://nutgram.dev/docs/usage/exceptions.md.

### Configure a logger

Pass a PSR-3 logger as the `logger` option of `Configuration` to log API requests and failed updates; `ConsoleLogger` is handy while polling. In Laravel, set `TELEGRAM_LOG_CHANNEL`. See https://nutgram.dev/docs/configuration/logging.md.

## Security

### Keep the token secret

Read the bot token from the environment, never commit it, and keep it out of logs and error reports: it is part of every Bot API URL, and whoever has it controls the bot.

### Validate Mini App and Login Widget data

Never trust the `initData` or login data sent by a browser. Validate it with `$bot->validateWebAppData($initData)` or `$bot->validateLoginData($data)`, which throw `InvalidDataException`, or with the `ValidateWebAppData` middleware in Laravel, and use the objects they return. See https://nutgram.dev/docs/usage/web_validation.md.

### Throttle expensive handlers

Limit how often a user can trigger costly handlers with `->throttle($maxAttempts, $decaySeconds)` on a handler, a group or the whole bot. See https://nutgram.dev/docs/usage/rate_limiting.md.

## Testing

### Test through updates with the fake bot

`Nutgram::fake()` runs your handlers on generated updates and records the API calls they make, without contacting Telegram. In Laravel tests, resolving `Nutgram::class` gives the fake bot with `routes/telegram.php` loaded. Hear an update, call `reply()`, then assert the calls. See the `nutgram-testing` skill and https://nutgram.dev/docs/testing/introduction.md.

## Framework integrations

### Laravel

Install `nutgram/laravel` instead of `nutgram/nutgram`. Define handlers in `routes/telegram.php`, run `php artisan nutgram:run` or `nutgram:listen` in development, and generate classes with the `nutgram:make:*` commands. The `config` array of `config/nutgram.php` holds options such as `timeout`, `conversation_ttl` and `polling`; the cache is the application's cache store, and the logger the channel named by `log_channel` (`TELEGRAM_LOG_CHANNEL`). Get the bot by injection, or with the `Telegram` facade. See https://nutgram.dev/docs/configuration/laravel.md.

### Symfony

Install `nutgram/symfony-bundle` and run `php bin/console nutgram:init`. Register the bot classes (`App\Telegram\`) as `public: true` and `shared: false` services, call `Conversation::refreshOnDeserialize()` in `config/telegram.php`, and define the `nutgram.cache` pool. See https://nutgram.dev/docs/configuration/symfony.md.
