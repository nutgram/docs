---
name: nutgram
description: Builds and maintains Telegram bots with Nutgram 5, the PHP framework for the Telegram Bot API (packages nutgram/nutgram, nutgram/laravel, nutgram/symfony-bundle). Use when PHP code uses SergiX44\Nutgram, when adding or changing a Telegram bot's commands, handlers, middleware, conversations, inline menus, keyboards or webhook, or when someone asks for a Telegram bot in PHP.
---

# Nutgram

Nutgram is a PHP framework for Telegram bots. A `Nutgram` instance registers handlers for incoming updates, then `run()` processes the updates through a running mode: polling or webhook. Every Telegram Bot API method is a method of the same instance.

Before writing or reviewing Nutgram code, read [references/best-practices.md](references/best-practices.md).

## Find out what the project uses

1. Check `composer.json`:
   - `nutgram/nutgram`: plain PHP. The bot is created with `new Nutgram($token, new Configuration(...))`.
   - `nutgram/laravel`: Laravel. The bot comes from the container, handlers live in `routes/telegram.php`, options in `config/nutgram.php`, the token in `TELEGRAM_TOKEN`.
   - `nutgram/symfony-bundle`: Symfony. Handlers live in `config/telegram.php`, options in `config/packages/nutgram.yaml`.

   This skill is for Nutgram 5: `nutgram/nutgram` ^5, `nutgram/laravel` ^2, `nutgram/symfony-bundle` ^2, PHP 8.4 or later. If the project is on 4.x, upgrade it with the `nutgram-upgrade` skill, or follow the 4.x docs at https://nutgram.dev/docs/4.x/introduction.
2. Find where handlers are registered (the file that calls `$bot->run()`, or the framework's routes file) and follow its structure: closures or classes, folders (the Laravel generators write to `app/Telegram`), middleware.
3. Find how updates arrive: polling (`$bot->run()` in a CLI process, `php artisan nutgram:run`) or a webhook (an HTTP route that calls `$bot->run()`), and which cache is configured.

## How Nutgram works

- **Handlers** are registered with `$bot->on*()` methods and receive the bot as first argument: `onCommand('start', ...)`, `onText('pattern', ...)`, `onCallbackQueryData('pattern', ...)`, `onMessage(...)`, `onPhoto(...)`, `onInlineQuery(...)`, and one for every update and message type. A handler is a closure, an invokable class name (`StartCommand::class`), or `[Class::class, 'method']`. Classes are built by the container, so their constructors can receive services.
- **Patterns**: `{name}` placeholders and regex groups become extra handler arguments: `onText('I want ([0-9]+) pizzas', function (Nutgram $bot, string $amount) {...})`. Constrain them with `->where()`, `->whereNumber()`, `->whereAlpha()`, `->whereAlphaNumeric()`, `->whereIn()`. A pattern must match a whole line of the text (add `.*` for a partial match), and matching is case sensitive unless you call `->insensitive()`.
- **Priority**: when a specific handler matches (command, text pattern, callback data, payload), the generic handlers for the same update (`onMessage`, `onMessageType`, `onCallbackQuery`...) do not run. `fallback()` and `fallbackOn()` run when nothing matched.
- **Context**: inside a handler, API methods default to the current chat (`$bot->sendMessage('Hi')`), and helpers read the current update: `$bot->message()`, `$bot->callbackQuery()`, `$bot->user()`, `$bot->chatId()`, `$bot->userId()`. They return `null` when the update has no such field.
- **Bot API**: methods keep Telegram's names and snake_case parameters; pass them as named arguments: `$bot->sendMessage(text: 'Hi', reply_markup: $keyboard)`. Telegram types are in `SergiX44\Nutgram\Telegram\Types\...`, enums such as `ParseMode`, `ChatAction`, `MessageType` and `UpdateType` in `SergiX44\Nutgram\Telegram\Properties\...`.
- **Middleware** is a callable `(Nutgram $bot, $next)` or an invokable class. `$bot->middleware()` applies to every handler, `->middleware()` to one handler or group. Call `$next($bot)` to continue. `$bot->group(fn (Nutgram $bot) => ...)` applies middleware, command scopes, throttling and tags to the handlers registered inside it.
- **Conversations** (`extends Conversation`) and **inline menus** (`extends InlineMenu`) keep a user in a multi-step flow. Their state is stored in the cache between updates.
- **Registration happens before `run()`**: registering a handler after the bot started throws an exception.
- **Errors**: `onException()` handles exceptions thrown by handlers, `onApiError()` the errors returned by Telegram.

## Add a feature

1. Pick the handler: a command goes to `onCommand()`, a reply keyboard button to `onText()` with the button text, an inline button to `onCallbackQueryData()` with its `callback_data`, a multi-step flow to a `Conversation`, an interactive inline message to an `InlineMenu`.
2. Write it as a closure if it is a few lines, otherwise as an invokable class in the project's bot folder. Laravel generates them: `php artisan nutgram:make:command`, `nutgram:make:handler`, `nutgram:make:conversation` (`--menu` for an inline menu), `nutgram:make:middleware`.
3. Register it with the other handlers. Give user-facing commands a description, so Telegram lists them in the command menu (`->description('...')`, or implement `Command`). The list is sent to Telegram by `$bot->registerMyCommands()`, run once at deploy time (`php artisan nutgram:register-commands` in Laravel, `php bin/console nutgram:register-commands` in Symfony).
4. Put checks shared by several handlers (permissions, loading the user) in middleware.
5. Test it with the fake bot: see the `nutgram-testing` skill.

## Examples

A plain PHP bot, run from the CLI in polling mode:

```php
<?php

use SergiX44\Nutgram\Nutgram;

require __DIR__.'/vendor/autoload.php';

$bot = new Nutgram(getenv('TELEGRAM_TOKEN'));

$bot->onCommand('start', function (Nutgram $bot) {
    $bot->sendMessage('Welcome!');
})->description('Start the bot');

$bot->onText('My name is {name}', function (Nutgram $bot, string $name) {
    $bot->sendMessage("Hi {$name}");
});

$bot->run();
```

A command class:

```php
use SergiX44\Nutgram\Handlers\Type\Command\Command;
use SergiX44\Nutgram\Nutgram;

class StartCommand implements Command
{
    public function __construct(private UserRepository $users)
    {
    }

    public function description(): string|array
    {
        return 'Start the bot';
    }

    public function __invoke(Nutgram $bot): void
    {
        $this->users->register($bot->userId());
        $bot->sendMessage('Welcome!');
    }
}

$bot->onCommand('start', StartCommand::class);
```

An inline keyboard and its callback:

```php
use SergiX44\Nutgram\Telegram\Types\Keyboard\InlineKeyboardButton;
use SergiX44\Nutgram\Telegram\Types\Keyboard\InlineKeyboardMarkup;

$bot->onCommand('order {id}', function (Nutgram $bot, string $id) {
    $bot->sendMessage(
        text: "Order #{$id}",
        reply_markup: new InlineKeyboardMarkup()->addRow(
            new InlineKeyboardButton('Cancel', callback_data: "order:cancel:{$id}"),
        ),
    );
})->whereNumber('id');

$bot->onCallbackQueryData('order:cancel:{id}', function (Nutgram $bot, string $id) {
    // cancel the order
    $bot->answerCallbackQuery(text: 'Order cancelled');
    $bot->editMessageText(text: "Order #{$id} cancelled");
});
```

A conversation:

```php
use SergiX44\Nutgram\Conversations\Conversation;
use SergiX44\Nutgram\Nutgram;

class FeedbackConversation extends Conversation
{
    public function start(Nutgram $bot): void
    {
        $bot->sendMessage('Send your feedback, or /cancel.');
        $this->next('saveFeedback');
    }

    public function saveFeedback(Nutgram $bot): void
    {
        if ($bot->isCallbackQuery()) {
            // A press on an older button: message() would be the message that holds the button.
            $bot->answerCallbackQuery(text: 'Please send your feedback as text.');
            return; // the next update runs this step again
        }

        $text = $bot->message()?->text;
        if ($text === null) {
            $bot->sendMessage('Please send your feedback as text.');
            return;
        }

        // store $text
        $bot->sendMessage('Thanks!');
        $this->end();
    }
}

$bot->onCommand('feedback', FeedbackConversation::class);

// A command interrupts the active conversation.
$bot->onCommand('cancel', fn (Nutgram $bot) => $bot->sendMessage('Cancelled.'));
```

## Run the bot

- **Development**: polling, the default running mode. Run the PHP script from the CLI; in Laravel `php artisan nutgram:run` (or `nutgram:listen`, which reloads the code after every update); in Symfony `php bin/console nutgram:run`. Polling runs until stopped: ask the user to start it rather than starting it yourself.
- **Production**: a webhook, with a persistent cache.
  - Plain PHP: the script behind the webhook URL registers the handlers, sets `$bot->setRunningMode(new Webhook('secret')->setSafeMode(true))` and calls `$bot->run()`. Set the webhook once: `$bot->setWebhook('https://example.com/telegram', secret_token: 'secret')`.
  - Laravel: `Route::post('/webhook', fn (Nutgram $bot) => $bot->run());` in `routes/api.php`, then `php artisan nutgram:hook:set https://example.com/api/webhook`. Laravel 11 and later have no `routes/api.php` until `php artisan install:api`; without it, put the route in `routes/web.php` and exclude its path from CSRF verification in `bootstrap/app.php` (`$middleware->validateCsrfTokens(except: ['webhook'])`). The running mode is chosen automatically (polling in the console, webhook in HTTP requests).
  - Symfony: a controller action that calls `$bot->run()`, then `php bin/console nutgram:hook:set <url>`.

## Documentation

Read the page about a feature before using it. Every page is plain Markdown at the URL below. The list of all pages is https://nutgram.dev/llms.txt. The Telegram Bot API itself is documented at https://core.telegram.org/bots/api.

| Topic | Page |
|---|---|
| Installation and every `Configuration` option | https://nutgram.dev/docs/configuration/installation.md |
| Cache | https://nutgram.dev/docs/configuration/cache.md |
| Logging | https://nutgram.dev/docs/configuration/logging.md |
| Laravel: config, artisan commands, webhook, facade, testing | https://nutgram.dev/docs/configuration/laravel.md |
| Symfony | https://nutgram.dev/docs/configuration/symfony.md |
| Polling, webhook, safe mode | https://nutgram.dev/docs/usage/getting_updates.md |
| Calling the Bot API: files, formatting, chunked messages, `asResponse()` | https://nutgram.dev/docs/usage/sending_requests.md |
| Every handler, patterns, priority, command descriptions and scopes | https://nutgram.dev/docs/usage/handlers.md |
| Middleware, groups, tags | https://nutgram.dev/docs/usage/middleware.md |
| Rate limiting | https://nutgram.dev/docs/usage/rate_limiting.md |
| Inline and reply keyboards | https://nutgram.dev/docs/usage/keyboards.md |
| Conversations | https://nutgram.dev/docs/usage/conversations.md |
| Inline menus | https://nutgram.dev/docs/usage/inline_menu.md |
| Update helpers, stored data, deep links, limits, enums | https://nutgram.dev/docs/usage/helpers.md |
| Macros and mixins | https://nutgram.dev/docs/usage/extend.md |
| Bulk messages | https://nutgram.dev/docs/usage/bulk_messenger.md |
| Mini App and Login Widget validation | https://nutgram.dev/docs/usage/web_validation.md |
| Exceptions and Telegram API errors | https://nutgram.dev/docs/usage/exceptions.md |
| Testing | https://nutgram.dev/docs/testing/introduction.md |
| Upgrading from 4.x | https://nutgram.dev/docs/upgrading/from-4.x-to-5.x.md |
