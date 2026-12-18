# Examples

This page contains some examples of how to use the testing framework.

We assume that the `$bot` is loaded as mentioned on the [Introduction](https://nutgram.dev/docs/testing/introduction.md) page.

## Send a message

**Test**

```php
$bot->hearText('/start')
    ->reply()
    ->assertReplyText('Hello World!');
```

**Handler**

```php
$bot->onCommand('start', function (Nutgram $bot) {
    $bot->sendMessage('Hello World!');
});
```

## Send multiple messages

**Test**

```php
$bot->hearText('/start')
    ->reply()
    ->assertSequence(
        fn (FakeNutgram $x) => $x->assertReplyText('foo'),
        fn (FakeNutgram $x) => $x->assertReplyText('bar'),
    );
```

**Handler**

```php
$bot->onCommand('start', function (Nutgram $bot) {
    $bot->sendMessage('foo');
    $bot->sendMessage('bar');
});
```

## Remove a keyboard

**Test**

```php
$bot->hearText('/remove_keyboard')
    ->reply()
    ->assertReplyMessage([
        'text' => 'Removing keyboard...',
        'reply_markup' => new ReplyKeyboardRemove(true),
    ])
    ->assertCalled('deleteMessage');
```

**Handler**

```php
$bot->onCommand('remove_keyboard', function (Nutgram $bot) {
    $message = $bot->sendMessage(
        text: 'Removing keyboard...',
        reply_markup: new ReplyKeyboardRemove(true),
    );
    $message->delete();
});
```

## OnlyDev Middleware

**Test**

```php title="unable to get stats"
$bot->onCommand('stats', function (Nutgram $bot) {
    $bot->sendMessage('Sensitive data');
})->middleware(OnlyDev::class);

$bot->hearText('/stats')
    ->reply()
    ->assertNoReply();
```

```php title="able to get stats"
$bot->onCommand('stats', function (Nutgram $bot) {
    $bot->sendMessage('Sensitive data');
})->middleware(OnlyDev::class);

$bot->setCommonUser(User::make(123456789, false, 'John'))      // needed to not get a random user id
    ->setCommonChat(Chat::make(123456789, ChatType::PRIVATE))  // needed to not get a random user id
    ->hearText('/stats')
    ->reply()
    ->assertReplyText('Sensitive data');
```

**Handler**

```php
class OnlyDev
{
    public function __invoke(Nutgram $bot, $next): void
    {
        if ($bot->user()?->id !== 123456789) {
            return;
        }

        $next($bot);
    }
}
```

## Feedback Conversation

**Test**

```php title="send feedback"
// first step
$bot->willStartConversation()
    ->hearText('/feedback')
    ->reply()
    ->assertReplyMessage([
        'text' => 'Send your feedback',
        'reply_markup' => new InlineKeyboardMarkup()->addRow(
            new InlineKeyboardButton('Cancel', callback_data: 'feedback.cancel'),
        ),
    ])
    ->assertActiveConversation();

// second step
$bot->hearText('this is a feedback')
    ->reply()
    ->assertReplyText('Thanks for your feedback!')
    ->assertNoConversation();
```

```php title="cancel feedback"
// first step
$bot->willStartConversation()
    ->hearText('/feedback')
    ->reply()
    ->assertReplyMessage([
        'text' => 'Send your feedback',
        'reply_markup' => new InlineKeyboardMarkup()->addRow(
            new InlineKeyboardButton('Cancel', callback_data: 'feedback.cancel'),
        ),
    ])
    ->assertActiveConversation();

// second step
$bot->hearCallbackQueryData('feedback.cancel')
    ->reply()
    ->assertReplyText('Feedback cancelled')
    ->assertCalled('answerCallbackQuery')
    ->assertNoConversation();
```

**Conversation**

```php title="Bot.php"
$bot->onCommand('feedback', FeedbackConversation::class);
```

```php title="FeedbackConversation.php"
class FeedbackConversation extends Conversation
{
    public function start(Nutgram $bot): void
    {
        // ask for feedback
        $bot->sendMessage(
            text: 'Send your feedback',
            reply_markup: new InlineKeyboardMarkup()->addRow(
                new InlineKeyboardButton('Cancel', callback_data: 'feedback.cancel')
            ),
        );

        // wait for the user to send feedback
        $this->next('getFeedback');
    }

    public function getFeedback(Nutgram $bot): void
    {
        //handle cancel button
        if ($bot->callbackQuery()?->data === 'feedback.cancel') {
            $bot->sendMessage('Feedback cancelled');
            $bot->answerCallbackQuery();

            //close conversation
            $this->end();
            return;
        }

        //get the input
        $feedback = $bot->message()?->text;

        //check valid input
        if ($feedback === null) {
            $bot->sendMessage('Invalid input, please send your feedback again');
            $this->start($bot);
            return;
        }

        //save the feedback
        // TODO: save $feedback to database

        // thanks the user
        $bot->sendMessage('Thanks for your feedback!');

        //close conversation
        $this->end();
    }
}
```
