---
name: nutgram-testing
description: Writes and fixes automated tests for Telegram bots built with Nutgram 5 (PHP), using its fake bot instead of the real Telegram API. Use when adding or debugging PHPUnit or Pest tests for Nutgram handlers, commands, middleware, conversations or inline menus, or when a test needs fake Telegram updates or API responses.
---

# Testing Nutgram bots

Nutgram's fake bot (`FakeNutgram`) runs your handlers on generated updates, records every Bot API request they make, and answers each one with a generated response. Nothing reaches Telegram, so tests are fast and need no token. Any test framework works; the examples use PHPUnit.

## Get a fake bot with your handlers

**Plain PHP**: `Nutgram::fake()` returns a fake bot without handlers. Register them with the code production uses: move the registration into a function or class that receives the bot, and call it in the test.

```php
use PHPUnit\Framework\TestCase;
use SergiX44\Nutgram\Nutgram;
use SergiX44\Nutgram\Testing\FakeNutgram;

final class StartCommandTest extends TestCase
{
    private FakeNutgram $bot;

    protected function setUp(): void
    {
        $this->bot = Nutgram::fake();
        registerHandlers($this->bot); // the function the production entry point calls
    }

    public function test_start_greets_the_user(): void
    {
        $this->bot
            ->hearText('/start')
            ->reply()
            ->assertReplyText('Welcome!');
    }
}
```

**Laravel**: in tests, the container returns the fake bot with `routes/telegram.php` loaded:

```php
$bot = app(Nutgram::class);

$bot->hearText('/start')->reply()->assertReplyText('Welcome!');
```

## Write a test

Every test follows the same order: hear an update, mock Telegram's responses if the code reads them, call `reply()`, then assert.

1. **Hear** the incoming update:
   - `hearText('/start')` or `hearText('hello')`: a text message (a command is text that starts with `/`);
   - `hearCallbackQueryData('order:cancel:42')`: a press on an inline button;
   - `hearMessage(['photo' => [...]])`: a message with the given fields;
   - `hearUpdateType(UpdateType::MY_CHAT_MEMBER, ['new_chat_member' => [...]])`: any update type, with some fields set;
   - `hearUpdate($update)`: a complete `Update` object.
2. **Mock** what Telegram returns, only when the handler uses the result of a call: `willReceivePartial(['dice' => ['emoji' => '🎲', 'value' => 4]])` overrides fields of the generated response, `willReceive([...])` replaces it.
3. **Reply**: `reply()` runs the update through the handlers, like `run()` does in production. Assertions only work after it.
4. **Assert** the requests made during that `reply()`. `index` is the position of the request, starting at 0.
   - `assertReplyText('Welcome!', index: 0)`: the text of a sent message;
   - `assertReplyMessage(['text' => 'Choose', 'reply_markup' => $keyboard], index: 0)`;
   - `assertReply('sendPhoto', ['caption' => 'Cat'], index: 0)`: any method, with some of its parameters;
   - `assertCalled('answerCallbackQuery', times: 1)`;
   - `assertSequence(fn (FakeNutgram $bot) => $bot->assertReplyText('first'), fn (FakeNutgram $bot) => $bot->assertReplyText('second'))`;
   - `assertNoReply()`;
   - `assertRaw(function (RequestData $request, ResponseData $response) {...})`: anything else; return a bool or assert inside;
   - `assertActiveConversation()` and `assertNoConversation()`.

`UpdateType` is `SergiX44\Nutgram\Telegram\Properties\UpdateType`; `RequestData` and `ResponseData` are in `SergiX44\Nutgram\Testing`.

## Users and chats

Generated updates come from a random user and chat. When the code depends on ids (admin checks, database lookups), set them:

```php
use SergiX44\Nutgram\Telegram\Properties\ChatType;
use SergiX44\Nutgram\Telegram\Types\Chat\Chat;
use SergiX44\Nutgram\Telegram\Types\User\User;

$this->bot
    ->setCommonUser(User::make(123456789, false, 'Ada'))
    ->setCommonChat(Chat::make(123456789, ChatType::PRIVATE))
    ->hearText('/stats')
    ->reply()
    ->assertReplyText('Sensitive data');
```

## Conversations and inline menus

Call `willStartConversation()` before the first step, then run one hear and `reply()` per step on the same fake bot. Every hear otherwise comes from a new random user and chat, so later steps would never reach the conversation: `willStartConversation()` keeps the first update's user and chat for the following ones (as `setCommonUser()` and `setCommonChat()` do), and lets `assertActiveConversation()` and `assertNoConversation()` work without ids.

```php
$this->bot->willStartConversation()
    ->hearText('/feedback')
    ->reply()
    ->assertReplyText('Send your feedback, or /cancel.')
    ->assertActiveConversation();

$this->bot->hearText('Great bot!')
    ->reply()
    ->assertReplyText('Thanks!')
    ->assertNoConversation();
```

Test every branch of a step: the expected input, unexpected input (a sticker, a button press, an empty message) and the way out (`/cancel` or a cancel button).

An `InlineMenu` sends Telegram only the part of `callback_data` before the `@`: a button declared with `callback_data: 'red@handleColor'` is pressed in a test with `hearCallbackQueryData('red')`. The menu answers the callback query itself, and edits its message with `editMessageText`.

## Middleware and files

- `withoutMiddleware([AuthMiddleware::class])` removes global middleware for the test; `overrideMiddleware([...])` replaces the global middleware list.
- A file passed as an `InputFile` (`InputFile::make($pathOrStream)`, `InputFile::makeFromString($content, 'report.pdf')`) goes out as a multipart request, which holds an `OutgoingResource` for it. A plain string is sent as is, as a `file_id` or URL. Check uploads with `assertRaw()`:

```php
->assertRaw(fn (RequestData $request) => $request->file('document')?->getName() === 'report.pdf');
```

`OutgoingResource` has `getName()`, `getMime()`, `getSize()` and `getStream()`.

## Debug a failing test

- `dump()` prints the requests of the last `reply()`; `dd()` prints them and stops.
- `getRequestHistory()` returns every request with its mocked response.
- No reply at all: check that the handler is registered on this fake bot, that a more specific handler or an active conversation did not take the update, and that a global middleware did not stop the chain. For a later conversation step, check that `willStartConversation()` was called.
- A random user or chat id breaks a check: set them with `setCommonUser()` and `setCommonChat()`.

## Documentation

- https://nutgram.dev/docs/testing/introduction.md: the fake bot and its base methods
- https://nutgram.dev/docs/testing/hearing.md: fake updates
- https://nutgram.dev/docs/testing/mocking.md: mocked responses and middleware
- https://nutgram.dev/docs/testing/asserting.md: every assertion, and files
- https://nutgram.dev/docs/testing/examples.md: complete examples, including a conversation
- https://nutgram.dev/docs/configuration/laravel.md: testing in Laravel
