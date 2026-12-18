# Keyboards

Nutgram provides a better way to create keyboards.

## Inline Keyboard

The `InlineKeyboardMarkup` class helps you to create inline keyboards.
Here is an example:

**Code**

```php
$bot->onCommand('start', function(Nutgram $bot){
    $bot->sendMessage(
        text: 'Welcome!',
        reply_markup: new InlineKeyboardMarkup()
            ->addRow(
                new InlineKeyboardButton('A', callback_data: 'type:a'),
                new InlineKeyboardButton('B', callback_data: 'type:b')
            )
    );
});

$bot->onCallbackQueryData('type:a', function(Nutgram $bot){
    $bot->answerCallbackQuery(
        text: 'You selected A'
    );
});

$bot->onCallbackQueryData('type:b', function(Nutgram $bot){
    $bot->answerCallbackQuery(
        text: 'You selected B'
    );
});
```

**Result**

![img](https://i.imgur.com/TC8RLoq.png)

> **Info**: To handle inline keyboard callbacks as a Menu, you can check the [Inline Menu](https://nutgram.dev/docs/usage/inline_menu.md) section.

## Reply Keyboard

The `ReplyKeyboardMarkup` class helps you to create reply keyboards.
Here is an example:

**Code**

```php
$bot->onCommand('start', function(Nutgram $bot){
    $bot->sendMessage(
        text: 'Welcome!',
        reply_markup: new ReplyKeyboardMarkup()->addRow(
            new KeyboardButton('Give me food!'),
            new KeyboardButton('Give me animal!'),
        )
    );
});

$bot->onText('Give me food!', function (Nutgram $bot) {
    $bot->sendMessage('Apple!');
});

$bot->onText('Give me animal!', function (Nutgram $bot) {
    $bot->sendMessage('Dog!');
});
```

**Result**

![img](https://i.imgur.com/3BZ9W8J.png)

### Optional keyboard parameters

You can pass optional parameters to the `ReplyKeyboardMarkup` class:

```php
new ReplyKeyboardMarkup(
    resize_keyboard: true,
    one_time_keyboard: true,
    input_field_placeholder: 'Type something',
    selective: true,
);
```

Check the [Telegram API documentation](https://core.telegram.org/bots/api#replykeyboardmarkup) for more information.

### Remove the Reply Keyboard

To remove the reply keyboard, you can use the `ReplyKeyboardRemove` class:

**Code**

```php
$bot->onCommand('cancel', function (Nutgram $bot) {
    $bot->sendMessage(
        text: 'Removing keyboard...',
        reply_markup: new ReplyKeyboardRemove(true),
    )?->delete();
});
```

**Result**

![img](https://i.imgur.com/cB2xQXv.gif)

## Force Reply

The `ForceReply` class helps you to force the user to reply to a message.
Here is an example:

**Code**

```php
$bot->onCommand('start', function(Nutgram $bot){
    $bot->sendMessage(
        text: 'Welcome!',
        reply_markup: new ForceReply(
            force_reply: true,
            input_field_placeholder: 'Type something',
            selective: true,
        ),
    );
});
```

**Result**

![img](https://i.imgur.com/0ZoAu2l.png)
