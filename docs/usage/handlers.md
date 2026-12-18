# Handlers

## Concept

The framework provides to you a nice API event-like to handling incoming updates:

```php
use SergiX44\Nutgram\Nutgram;

$bot = new Nutgram($_ENV['TOKEN']);

$bot->onMessage(function (Nutgram $bot) {
    $bot->sendMessage('You sent a message!');
});

$bot->run();
```

Every `->on*` handler is called based on the update type defined
in [Telegram's update object](https://core.telegram.org/bots/api#update), there are also some specific handlers, which
may respond based on specific patterns or types of messages.

As you can also see from the example above, some required parameters (like the `chat_id`) can be **omitted**, while the
bot is in the context of managing an update, so those fields **are automatically extracted from the current update**.

Of course, **you can override them at any time**, simply by specifying them in the method call.

## Available Handlers

Here a full list of all the handler that listens to specific type of updates:

### Update Handlers

- `onUpdate($callable)` (generic): Handles any incoming update.
- `onMessage($callable)` (generic): Handles any incoming message.
- `onMessageType(string $type, $callable)` (specific): Handles messages defined by type.
- `onEditedMessage($callable)` (generic): Handles any incoming edited message.
- `onChannelPost($callable)` (generic): Handles any message posted in a channel where the bot is administrator.
- `onEditedChannelPost($callable)` (generic): Handles any message edited in a channel where the bot is administrator.
- `onBusinessConnection($callable)` (generic): Handles any incoming business connection.
- `onEditedBusinessMessage($callable)` (generic): Handles any incoming edited business message.
- `onDeletedBusinessMessages($callable)` (generic): Handles any incoming deleted business messages.
- `onMessageReaction($callable)` (generic): Handles any incoming message reaction.
- `onMessageReactionCount($callable)` (generic): Handles any incoming message reaction count.
- `onInlineQuery($callable)` (generic): Handles any incoming inline query.
- `onInlineQueryText(string $pattern, $callable)` (specific): Handles any incoming inline query with a specific pattern, similar to `onText`.
- `onChosenInlineResult($callable)` (generic): Handles any incoming chosen inline result.
- `onChosenInlineResultQuery($callable)` (specific): Handles any incoming chosen inline result with a specific pattern, similar to `onText`.
- `onCallbackQuery($callable)` (generic): Handles any incoming callback query.
- `onCallbackQueryData(string $pattern, $callable)` (specific): Handles callback query with a specific pattern, similar to `onText`.
- `onShippingQuery($callable)` (generic): Handles any incoming shipping query.
- `onPreCheckoutQuery($callable)` (generic): Handles any incoming pre checkout query.
- `onPreCheckoutQueryPayload(string $pattern, $callable)` (specific): Handles any incoming pre checkout query with a specific payload pattern.
- `onPaidMediaPurchased($callable)` (generic): Handles any incoming paid media purchased.
- `onPaidMediaPurchasedPayload(string $pattern, $callable)` (specific): Handles any incoming paid media purchased with a specific payload pattern.
- `onUpdatePoll($callable)` (generic): Handles any incoming poll.
- `onPollAnswer($callable)` (generic): Handles any incoming poll answer.
- `onMyChatMember($callable)` (generic): Handles any chat member when updated.
- `onChatMember($callable)` (generic): Handles any chat member in other chats when updated.
- `onChatJoinRequest($callable)` (generic): Handles any chat join request.
- `onChatJoinRequestQuery(string $pattern, $callable)` (specific): Handles any chat join request with a specific query pattern.
- `onChatBoost($callable)` (generic): Handles any chat boost.
- `onRemovedChatBoost($callable)` (generic): Handles any removed chat boost.
- `onManagedBotUpdated($callable)` (generic): Handles any managed bot update.
- `onGuestMessage($callable)` (generic): Handles any guest message.
- `onBotSubscriptionUpdated($callable)` (generic): Handles any bot subscription update.
- `onBotSubscriptionUpdatedPayload(string $pattern, $callable)` (specific): Handles any bot subscription update with a specific payload pattern.

### Message Handlers

- `onText(string $pattern, $callable, UpdateType $target = UpdateType::MESSAGE)` (specific): Handles text messages that match the given pattern (regex or parameters).
- `onCommand(string $command, $callable, UpdateType $target = UpdateType::MESSAGE)` (specific): Handles text messages that begin with `/`.\
  Automatically parses commands like `cmd@botname`.
- `onRichMessage($callback)` (generic): Handles any rich message.
- `onAnimation($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles animation messages
- `onAudio($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles audio messages.
- `onDocument($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles document messages.
- `onPhoto($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles photo messages.
- `onSticker($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles sticker messages.
- `onVideo($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles video messages.
- `onVideoNote($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles video\_note messages.
- `onVoice($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles voice messages.
- `onContact($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles contact messages.
- `onDice($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles dice messages.
- `onGame($callable)` (generic): Handles game messages.
- `onMessagePoll($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles poll messages.
- `onVenue($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles venue messages.
- `onLocation($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles location messages.
- `onStory($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles story messages.
- `onNewChatMembers($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles new\_chat\_members messages.
- `onLeftChatMember($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles left\_chat\_member messages.
- `onChatOwnerLeft($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles chat\_owner\_left messages.
- `onChatOwnerChanged($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles chat\_owner\_changed messages.
- `onNewChatTitle($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles new\_chat\_title messages.
- `onNewChatPhoto($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles new\_chat\_photo messages.
- `onDeleteChatPhoto($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles delete\_chat\_photo messages.
- `onGroupChatCreated($callable)` (generic): Handles group\_chat\_created messages.
- `onSupergroupChatCreated($callable)` (generic): Handles supergroup\_chat\_created messages.
- `onChannelChatCreated($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles channel\_chat\_created messages.
- `onMessageAutoDeleteTimerChanged($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles message\_auto\_delete\_timer\_changed messages.
- `onMigrateToChatId($callable)` (generic): Handles migrate\_to\_chat\_id messages.
- `onMigrateFromChatId($callable)` (generic): Handles migrate\_from\_chat\_id messages.
- `onPinnedMessage($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles pinned\_message messages.
- `onInvoice($callable)` (generic): Handles invoice messages.
- `onSuccessfulPayment($callable)` (generic): Handles successful\_payment messages.
- `onSuccessfulPaymentPayload(string $pattern, $callable)` (specific): Handles successful\_payment messages with a specific payload pattern.
- `onRefundedPayment($callable)` (generic): Handles refunded\_payment messages.
- `onRefundedPaymentPayload(string $pattern, $callable)` (specific): Handles refunded\_payment messages with a specific payload pattern.
- `onUsersShared($callable)` (generic): Handles any users shared.
- `onChatShared($callable)` (generic): Handles any chat shared.
- `onConnectedWebsite($callable)` (generic): Handles connected\_website messages.
- `onPassportData($callable)` (generic): Handles any incoming passport data messages.
- `onProximityAlertTriggered($callable)` (generic): Handles proximity\_alert\_triggered messages.
- `onBoostAdded($callable)` (generic): Handles boost\_added messages.
- `onDirectMessagePriceChanged($callable)` (generic): Handles direct\_message\_price\_changed messages.
- `onChecklist($callable)` (generic): Handles checklist messages.
- `onChecklistTasksDone($callable)` (generic): Handles checklist\_tasks\_done messages.
- `onChecklistTasksAdded($callable)` (generic): Handles checklist\_tasks\_added messages.
- `onForumTopicCreated($callable)` (generic): Handles any forum topic created.
- `onForumTopicEdited($callable)` (generic): Handles any forum topic edited.
- `onForumTopicClosed($callable)` (generic): Handles any forum topic closed.
- `onForumTopicReopened($callable)` (generic): Handles any forum topic reopened.
- `onGiveawayCreated($callable)` (generic): Handles giveaway created messages.
- `onGiveaway($callable)` (generic): Handles any giveaway.
- `onGiveawayWinners($callable)` (generic): Handles giveaway winners messages.
- `onGiveawayCompleted($callable)` (generic): Handles giveaway completed messages.
- `onVideoChatScheduled($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles video\_chat\_scheduled messages.
- `onVideoChatStarted($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles video\_chat\_started messages.
- `onVideoChatEnded($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles video\_chat\_ended messages.
- `onVideoChatParticipantsInvited($callable, UpdateType $target = UpdateType::MESSAGE)` (generic): Handles video\_chat\_participants\_invited messages.
- `onWebAppData($callable)` (generic): Handles web\_app\_data messages.
- `onManagedBotCreated($callable)` (generic): Handles managed\_bot\_created messages.
- `onPollOptionAdded($callable)` (generic): Handles poll\_option\_added messages.
- `onPollOptionDeleted($callable)` (generic): Handles poll\_option\_deleted messages.
- `onCommunityChatAdded($callable)` (generic): Handles community\_chat\_added messages.
- `onCommunityChatRemoved($callable)` (generic): Handles community\_chat\_removed messages.

### Special Handlers

- `fallback($callable)` (special): This handler if defined will be called if no handler, specific or generic, has been found for the current update.
- `fallbackOn(string $type, $callable)` (special): This handler has the same behavior as the previous one, but allows you to put a filter on the type of updates it can handle.
- `onException($callable)` (special): This handler will be called whenever the handling of an update throws an exception, if undefined the exception will not be caught.\
  Check the next paragraph for more details.
- `onApiError($callable)` (special): This handler will be called every time a call to Telegram's api fails, if undefined the exception will not be caught.\
  Check the next paragraph for more details.
- `beforeApiRequest($callable)` (special): This handler will be called before every call to Telegram's api, if undefined the call will be made without any modification.\
  Check the next paragraph for more details.
- `afterApiRequest($callable)` (special): This handler will be called after every call to Telegram's api, if undefined the call will be made without any modification.\
  Check the next paragraph for more details.

## Specific & Special Handlers

### `onCommand`

```php
use SergiX44\Nutgram\Nutgram;

$bot = new Nutgram($_ENV['TOKEN']);

// Called when a message contains the command "/start someParameter"
$bot->onCommand('start {parameter}', function (Nutgram $bot, $parameter) {
    $bot->sendMessage("The parameter is {$parameter}");
});

// Called on command "/help"
$bot->onCommand('help', function (Nutgram $bot) {
    $bot->sendMessage('Help me!');
});

$bot->run();
```

### `onText`

For text messages, is possible also put parameters to match a regex, or to match part of text:

```php
use SergiX44\Nutgram\Nutgram;

$bot = new Nutgram($_ENV['TOKEN']);

// ex. called when a message contains "My name is Mario"
$bot->onText('My name is {name}', function (Nutgram $bot, $name) {
    $bot->sendMessage("Hi {$name}");
});

// ex. called when a message contains "I want 6 pizzas"
$bot->onText('I want ([0-9]+) pizzas', function (Nutgram $bot, $n) {
    $bot->sendMessage("You will get {$n} pizzas!");
});

$bot->run();
```

### `onMessageType`

It's like the `onMessage` handler, but you can specify to which type of message you should handle:

```php
use SergiX44\Nutgram\Nutgram;
use SergiX44\Nutgram\Telegram\Properties\MessageType;

$bot = new Nutgram($_ENV['TOKEN']);

// Called only when you send a photo
$bot->onMessageType(MessageType::PHOTO, function (Nutgram $bot) {
    $photos = $bot->message()->photo;
    $bot->sendMessage('Nice pic!');
});

// Called only when you send an audio file
$bot->onMessageType(MessageType::AUDIO, function (Nutgram $bot) {
    $audio = $bot->message()->audio;
    $bot->sendMessage('I love this song!');
});

$bot->run();
```

You can see all the constants, in
the [MessageType::class](https://github.com/nutgram/nutgram/blob/master/src/Telegram/Properties/MessageType.php).

### `onCallbackQueryData`

It's like the `onText` handler, but you can specify to which `data` contained in CallbackQuery to handle:

```php
use SergiX44\Nutgram\Nutgram;

$bot = new Nutgram($_ENV['TOKEN']);

$bot->onCommand('start', function (Nutgram $bot) {
    $bot->sendMessage(
        text: 'Choose an option:',
        reply_markup: new InlineKeyboardMarkup()->addRow(
            new InlineKeyboardButton('One', callback_data: 'one'),
            new InlineKeyboardButton('Two', callback_data: 'two'),
            new InlineKeyboardButton('Cancel', callback_data: 'cancel'),
        )
    );
});

$bot->onCallbackQueryData('one|two', function (Nutgram $bot) {
    $bot->sendMessage('Nice!');
    $bot->answerCallbackQuery();
});

$bot->onCallbackQueryData('cancel', function (Nutgram $bot) {
    $bot->sendMessage('Canceled!');
    $bot->answerCallbackQuery();
});

$bot->run();
```

The same thing also applies for custom parameters:

```php
use SergiX44\Nutgram\Nutgram;

$bot = new Nutgram($_ENV['TOKEN']);

$bot->onCommand('start', function (Nutgram $bot) {
    $bot->sendMessage(
        text: 'Choose an option:',
        reply_markup: new InlineKeyboardMarkup()->addRow(
            new InlineKeyboardButton('One', callback_data: 'number 1'),
            new InlineKeyboardButton('Two', callback_data: 'number 2'),
            new InlineKeyboardButton('Cancel', callback_data: 'cancel'),
        )
    );
});

$bot->onCallbackQueryData('number {param}', function (Nutgram $bot, $param) {
    $bot->sendMessage($param); // 1 or 2
    $bot->answerCallbackQuery();
});

$bot->onCallbackQueryData('cancel', function (Nutgram $bot) {
    $bot->sendMessage('Canceled!');
    $bot->answerCallbackQuery();
});

$bot->run();
```

### `fallback`

This handler, if defined, will be called every time an `Update` will not match any other defined handler:

```php
use SergiX44\Nutgram\Nutgram;

$bot = new Nutgram($_ENV['TOKEN']);

// But the user send something else than /start
$bot->onCommand('start', function (Nutgram $bot) {
    $bot->sendMessage('Started!');
});

$bot->fallback(function (Nutgram $bot) {
    $bot->sendMessage('Sorry, I don\'t understand.');
});

$bot->run();
```

### `fallbackOn`

This has the same behaviour of the `fallback`, but allow you to define handlers based on the `Update` type:

```php
use SergiX44\Nutgram\Nutgram;
use SergiX44\Nutgram\Telegram\Properties\UpdateType;

$bot = new Nutgram($_ENV['TOKEN']);

// define some handlers ...

// Called only for unmatched callback queries
$bot->fallbackOn(UpdateType::CALLBACK_QUERY, function (Nutgram $bot) {
    $bot->answerCallbackQuery();
    $bot->editMessageReplyMarkup([/* ... */]);
});

// Called only for unmatched messages
$bot->fallbackOn(UpdateType::MESSAGE, function (Nutgram $bot) {
    $bot->sendMessage('Sorry, I don\'t understand.');
});

$bot->run();
```

You can see all the constants, in
the [UpdateType::class](https://github.com/nutgram/nutgram/blob/master/src/Telegram/Properties/UpdateType.php).

### `onException`

This handler, if defined, will be called if something on your other handlers goes wrong, passing the `$exception` as
second argument:

```php
use SergiX44\Nutgram\Nutgram;

$bot = new Nutgram($_ENV['TOKEN']);

// define some handlers ...

// and exception is thrown...
$bot->onMessage(function (Nutgram $bot) {
    // do stuff
    throw new Exception('Oh no!');
});

// ... and passed to the exception handler
$bot->onException(function (Nutgram $bot, \Throwable $exception) {
    echo $exception->getMessage(); // Oh no!
    $bot->sendMessage('Whoops!');
});

$bot->run();
```

> **Tip**: For a more specific exception handling, you can visit the [Handling Exceptions](https://nutgram.dev/docs/usage/exceptions.md#onexception-handler-explicit) section.

### `onApiError`

The same concept of the `onException`, but for outgoing requests:

```php
use SergiX44\Nutgram\Nutgram;
use SergiX44\Nutgram\Telegram\Exceptions\TelegramException;

$bot = new Nutgram($_ENV['TOKEN']);

$bot->onMessage(function (Nutgram $bot) {
    $bot->sendMessage(
        text: 'Invalid call!',
        chat_id: null,
    );
});

$bot->onApiError(function (Nutgram $bot, TelegramException $exception) {
    echo $exception->getMessage(); // Bad Request: chat not found
    echo $exception->getCode(); // 400
});

$bot->run();
```

> **Tip**: For a more specific error handling, you can visit the [Handling Exceptions](https://nutgram.dev/docs/usage/exceptions.md#telegram-api-exceptions) section.

### `beforeApiRequest`

This handler, if defined, will be called before every outgoing request, passing the `$request` as second argument:

```php
use SergiX44\Nutgram\Nutgram;

$bot = new Nutgram($_ENV['TOKEN']);

$bot->beforeApiRequest(function (Nutgram $bot, array $request, string $endpoint) {
    // modify the outgoing request changing the text of the message if the endpoint is sendMessage
    if($endpoint === 'sendMessage'){
        $request['json']['text'] = 'Modified!';
    }

    return $request;
});

$bot->run();
```

### `afterApiRequest`

This handler, if defined, will be called after every outgoing request, passing the `$response` as second argument:

```php
use SergiX44\Nutgram\Nutgram;

$bot = new Nutgram($_ENV['TOKEN']);

$bot->afterApiRequest(function (Nutgram $bot, object $response) {
    // print a value from the response
    echo $response->result->text;

    // modify the response
    $response->result->text = 'Modified!';

    return $response;
});

$bot->run();
```

## Handlers Pattern

Nutgram offers a powerful way to handle commands and specific handlers using a pattern system based on regex.\
You can use regex to match specific parts of the text, and you can also use named parameters to extract values from the text.

```php
// called on command "/start"
$bot->onCommand('start', function (Nutgram $bot) {
    $bot->sendMessage('This is the start command!');
});

// called on command "/hello Mario" (named parameter)
$bot->onCommand('hello {name}', function (Nutgram $bot, string $name) {
    $bot->sendMessage("Hi, {$name}!");
});

// called on text "I want 6 portions of cake" (regex)
$bot->onText('I want ([0-9]+) portions of (pizza|cake)', function (Nutgram $bot, string $amount, string $dish) {
    $bot->sendMessage("You will get {$amount} portions of {$dish}!");
});
```

### Case insensitive

By default, the pattern is **case sensitive**, but you can make it case insensitive by calling the `insensitive()` method on the handler:

```php
// called only on text "hello"
$bot->onText('hello', function (Nutgram $bot) {)
    $bot->sendMessage('Hello!');
});

// called on text "Hello", "HELLO", "hElLo" and so on
$bot->onText('hello', function (Nutgram $bot) {)
    $bot->sendMessage('Hello!');
})->insensitive();
```

You can also use the `insensitive()` method in group method:

```php
$bot->group(function () use (Nutgram $bot) {
    $bot->onText('hello', function (Nutgram $bot) {)
        $bot->sendMessage('Hello!');
    });
    $bot->onText('hi', function (Nutgram $bot) {)
        $bot->sendMessage('Hi!');
    });
})->insensitive();
```

### Named parameters constraints

You may constrain the format of your named parameters using the `where` method on a handler.
The `where` method accepts the name of the parameter and a regular expression defining how the parameter should be constrained:

```php
$bot->onCommand('hello {name}', HelloCommand::class)
    ->where('name', '[A-Za-z]+');

$bot->onCommand('hello {name} {age}', HelloCommand::class)
    ->where(['name' => '[A-Za-z]+', 'age' => '[0-9]+']);
```

> **Info**: By default, parameters are constrained by the default regular expression `.*`.

Here is the list of the other available constraints:

- `whereIn(string $parameter, array $values)`\
  The parameter must be contained in the given array.

```php
$bot->onCommand('confirm {answer}', ConfirmCommand::class)
    ->whereIn('answer', ['y','n']);
```

- `whereAlpha(string $parameter)`\
  The parameter must be entirely alphabetic characters.

```php
$bot->onCommand('hello {name}', HelloCommand::class)
    ->whereAlpha('name');
```

- `whereNumber(string $parameter)`\
  The parameter must be entirely numeric characters.

```php
$bot->onCommand('age {age}', AgeCommand::class)
    ->whereNumber('age');
```

- `whereAlphaNumeric(string $parameter)`\
  The parameter must be entirely alpha-numeric characters.

```php
$bot->onCommand('hello {name}', HelloCommand::class)
    ->whereAlphaNumeric('name');
```

You can also use the `where` methods in group method:

```php
$bot->group(function () use (Nutgram $bot) {
    $bot->onCommand('create {name}', CreateCommand::class);
    $bot->onCommand('delete {name}', DeleteCommand::class);
})->whereAlpha('name');
```

### Custom parameters binding

You can also bind custom parameters to the handler using the `bindParameter` method:

```php
$bot = new Nutgram($_ENV['TOKEN']);
$bot->bindParameter('hex', function(Container $container, string $value){
    return Color::fromHex($value);
});

$bot->onCommand('color {hex}', function(Nutgram $bot, Color $color){
    $bot->sendMessage("The color is {$color->name}");
});
```

## Handlers Priority

> **Caution**: If you declare ![](https://img.shields.io/badge/-SPECIFIC-blue) handlers,
> they will block the execution of ![](https://img.shields.io/badge/-GENERIC-brightgreen) handlers.\
> **Please keep this in mind when using Nutgram.**

Some examples to clarify this:

**Text**

```php
// Input text: something

// Specific handler: ✅ it will be executed!
$bot->onText('something', SomethingHandler::class);

// Generic handler: ❌ it will not be executed!
$bot->onMessageType(MessageType::TEXT, MessageTypeTextHandler::class);

// Generic handler: ❌ it will not be executed!
$bot->onMessage(MessageHandler::class);
```

**SuccessfulPayment**

```php
// Input payload: donation

// Specific handler: ✅ it will be executed!
$bot->onSuccessfulPaymentPayload('donation', DonationHandler::class);

// Generic handler: ❌ it will not be executed!
$bot->onSuccessfulPayment(SuccessfulPaymentHandler::class);
```

**CallbackQuery**

```php
// Input payload: mydata

// Specific handler: ✅ it will be executed!
$bot->onCallbackQueryData('mydata', MyDataHandler::class);

// Generic handler: ❌ it will not be executed!
$bot->onCallbackQuery(CallbackQueryHandler::class);
```

**PreCheckoutQuery**

```php
// Input payload: mydata

// Specific handler: ✅ it will be executed!
$bot->onPreCheckoutQueryPayload('mydata', MyDataHandler::class);

// Generic handler: ❌ it will not be executed!
$bot->onPreCheckoutQuery(PreCheckoutQueryHandler::class);
```

## Disable handler registration

You can disable the registration of a specific handler, using the `unless` method:

```php
$donationEnabled = false;

$bot->onCommand('donate', DonateConversation::class)->unless($donationEnabled);
$bot->onCommand('start donate', DonateConversation::class)->unless($donationEnabled);
$bot->onPreCheckoutQuery(PreCheckoutQueryHandler::class)->unless($donationEnabled);
$bot->onSuccessfulPayment(SuccessfulPaymentHandler::class)->unless($donationEnabled);

// or

$bot->group(function(){
    $bot->onCommand('donate', DonateConversation::class);
    $bot->onCommand('start donate', DonateConversation::class);
    $bot->onPreCheckoutQuery(PreCheckoutQueryHandler::class);
    $bot->onSuccessfulPayment(SuccessfulPaymentHandler::class);
})->unless($donationEnabled);
```

> **Caution**: The `unless` method will be executed only when the handler is registered, not when it is executed.\
> If you need to stop the execution of a handler at runtime, you can use a [Middleware](https://nutgram.dev/docs/usage/middleware.md).

## Automatically register bot commands

The framework can also automatically set the bot commands for you, if you configure the **description** on it:

**Inline**

```php
use SergiX44\Nutgram\Nutgram;

$bot = new Nutgram($_ENV['TOKEN']);

// Called on command "/start"
// It's possible to set a description for each command
// this WILL be automatically registered
$bot->onCommand('start', function (Nutgram $bot) {
    return $bot->sendMessage('Hello, world!');
})->description('The start command!');

// Called on command "/secret"
// this WILL NOT be automatically registered
$bot->onCommand('secret', function (Nutgram $bot) {
    return $bot->sendMessage('Shhh');
});
```

**OOP + Interface**

```php
// 1. create a command class like "StartCommand.php":

namespace App\Telegram\Commands;

use SergiX44\Nutgram\Handlers\Type\Command\Command;
use SergiX44\Nutgram\Nutgram;

class StartCommand implements Command
{
    public function description(): string|array
    {
        return 'A lovely start command';
    }

    public function handle(Nutgram $bot): void
    {
        $bot->sendMessage('Hello there!');
    }
}

// 2. Register StartCommand inside Nutgram

$bot->onCommand('start', StartCommand::class);
```

If you want to "hide" a command, simply don't implement the `Command` interface
and don't call the `description` method after the `onCommand` method.

### Language code support

Nutgram also supports the ability to set the language code for each command.

To set a command for a specific language, you can use the `description` method with an array of
two-letter ISO 639-1 language code as keys
and the description as value.

You can specify `*` as a wildcard for all languages not explicitly set.

#### No language code

Commands will be applied to all users from the given scope, for whose language there are no dedicated commands.

**Inline**

```php
$bot->onCommand('start', StartCommand::class)->description('The start command!');
//or
$bot->onCommand('start', StartCommand::class)->description(['*' => 'The start command!']);
```

**OOP + Interface**

```php
// 1. create a command class like "StartCommand.php":
use SergiX44\Nutgram\Handlers\Type\Command\Command;
use SergiX44\Nutgram\Nutgram;

class StartCommand implements Command
{
    public function description(): string|array
    {
        return 'The start command!';
    }

    public function handle(Nutgram $bot): void
    {
        $bot->sendMessage('Hello there!');
    }
}

// 2. Register StartCommand inside Nutgram
$bot->onCommand('start', StartCommand::class);
```

#### Specific language code

**Inline**

```php
$bot->onCommand('start', StartCommand::class)->description([
    'it' => 'Il comando start!', // Italian
    'es' => 'El comando start!', // Spanish
    '*' => 'The start command!', // All other languages
]);
```

**OOP + Interface**

```php
// 1. create a command class like "StartCommand.php":
use SergiX44\Nutgram\Handlers\Type\Command\Command;
use SergiX44\Nutgram\Nutgram;

class StartCommand implements Command
{
    public function description(): string|array
    {
        return [
            'it' => 'Il comando start!', // Italian
            'es' => 'El comando start!', // Spanish
            '*' => 'The start command!', // All other languages
        ];
    }

    public function handle(Nutgram $bot): void
    {
        $bot->sendMessage('Hello there!');
    }
}

// 2. Register StartCommand inside Nutgram
$bot->onCommand('start', StartCommand::class);
```

### Ephemeral support

You can mark your commands as [ephemeral](https://core.telegram.org/bots/api#ephemeral-messages-and-commands).

**onCommand Handler**

```php
$bot->onCommand('start', StartCommand::class)
    ->description('The start command')
    ->ephemeral();
```

**OOP + Interfaces**

```php
// 1. create a command class like "StartCommand.php":
class StartCommand implements Command, Ephemeral
{
    public function description(): string|array
    {
        return 'Start command';
    }

    public function ephemeral(): bool
    {
        return true;
    }

    public function handle(Nutgram $bot): void
    {
        $bot->sendMessage('Hello there!');
    }
}

// 2. Register StartCommand inside Nutgram
$bot->registerCommand(StartCommand::class);
```

### Scope support

[Command Scopes](https://core.telegram.org/bots/features#command-scopes) allows for more granular control over which users or groups can see specific commands in the bot.

#### How to set a scope

**Inline**

Just use the `scope` method:

```php
//single scope
$bot
    ->onCommand('start',  StartCommand::class)
    ->description('Start command')
    ->scope(new BotCommandScopeAllPrivateChats);

// multiple scope (multiple calls)
$bot
    ->onCommand('start',  StartCommand::class)
    ->description('Start command')
    ->scope(new BotCommandScopeAllPrivateChats)
    ->scope(new BotCommandScopeAllGroupChats);

// multiple scope (as array)
$bot
    ->onCommand('start',  StartCommand::class)
    ->description('Start command')
    ->scope([
        new BotCommandScopeAllPrivateChats,
        new BotCommandScopeAllGroupChats,
    ]);
```

**OOP + Interfaces**

To use command scopes you need to implement the `WithScope` interface.

```php
use SergiX44\Nutgram\Handlers\Type\Command\Command;
use SergiX44\Nutgram\Handlers\Type\Command\WithScopes;
use SergiX44\Nutgram\Nutgram;

class StartCommand implements Command, WithScope
{
    public function description(): string|array
    {
        return 'Start command';
    }

    public function scopes(): array
    {
        return [
            new BotCommandScopeAllPrivateChats,
        ];
    }

    public function handle(Nutgram $bot): void
    {
        $bot->sendMessage('Hello there!');
    }
}
```

#### Available scopes

- `new BotCommandScopeDefault();`
- `new BotCommandScopeAllChatAdministrators();`
- `new BotCommandScopeAllGroupChats();`
- `new BotCommandScopeAllPrivateChats();`
- `new BotCommandScopeChat(chat_id: 123);`
- `new BotCommandScopeChatAdministrators(chat_id: 123);`
- `new BotCommandScopeChatMember(chat_id: 123, user_id: 987);`

For a description of each scope, please refer to the [official documentation](https://core.telegram.org/bots/api#botcommandscope) page.

### Registering commands

To register the commands, you can use the `registerMyCommands` method, which will automatically call the `setMyCommands` method:

```php
$bot->registerMyCommands();
```

And the result will be:

![commands](https://i.imgur.com/65ofrw7.png)

> **Caution**: Please do not use the `registerMyCommands` method in the same file where you register your bot handlers when using the [**Webhook**](https://nutgram.dev/docs/usage/getting_updates.md#webhook) running mode,
> because the bot will register your commands on every webhook call, causing a lot of useless requests. Just call the method manually or after a deploy.

## OOP

So far you have seen handlers defined only as closures. But the framework, any definition that accepts a `$callable`, also
accepts a class-method definition, or invokable classes, like this:

```php
use SergiX44\Nutgram\Nutgram;

class MyCommand {

    public function __invoke(Nutgram $bot, $param)
    {
      //do stuff
    }
}
```

```php
use SergiX44\Nutgram\Nutgram;

$bot = new Nutgram($_ENV['TOKEN']);

// all of those are valid definitions:
$bot->onCommand('start {param}', MyCommand::class); // with __invoke
$bot->onCommand('start1 {param}', [MyCommand::class, 'handle']); // class-method
$bot->onCommand('start2 {param}', [$instance, 'handle']); // instance-method

$bot->run();
```
