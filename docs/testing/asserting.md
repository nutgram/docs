# Available Assertions

## Overview

The assertions are the ones that perform the checks to ensure that things are going as planned.

> **Caution**: The assertions must be called after the `reply()` method!

### Example

We assume that the `$this->bot` is loaded as mentioned on the [Introduction](https://nutgram.dev/docs/testing/introduction.md) page.

**Test**

```php
$this->bot
     ->hearText('foo')
     ->reply()
     ->assertReplyText('bar');
```

**Handler**

```php
$bot->onText('foo', function (Nutgram $bot) {
    $bot->sendMessage('bar');
});
```

## Available Assertions

- [`assertRaw()`](#assertraw)
- [`assertCalled()`](#assertcalled)
- [`assertReply()`](#assertreply)
- [`assertReplyMessage()`](#assertreplymessage)
- [`assertReplyText()`](#assertreplytext)

* [`assertActiveConversation()`](#assertactiveconversation)
* [`assertNoConversation()`](#assertnoconversation)
* [`assertNoReply()`](#assertnoreply)
* [`assertSequence()`](#assertsequence)

### assertRaw

The `assertRaw()` method allows you to perform custom assertions on outgoing Telegram API requests and their responses.

The callback receives two objects:

- **`RequestData`**: Inspect request parameters, headers, and uploaded files.
- **`ResponseData`**: Inspect response data, status, and errors.

#### Usage

You can either return a boolean or use assertions directly without returning a value.

```php
// Using a boolean return
->assertRaw(function (RequestData $request, ResponseData $response): bool {
    return $request->get('chat_id') === 123;
});

// Using assertions
->assertRaw(function (RequestData $request, ResponseData $response): void {
    expect($request->get('chat_id'))->toBe(123);
    expect($request->get('text'))->toBe('Hello!');
    expect($response->isOk())->toBeTrue();
});
```

#### Available Methods

| Object         | Methods                                                                                                     |
| -------------- | ----------------------------------------------------------------------------------------------------------- |
| `RequestData`  | `get()`, `getRaw()`, `has()`, `missing()`, `file()`, `header()`, `hasHeader()`, `isMultipart()`, `method()` |
| `ResponseData` | `get()`, `has()`, `missing()`, `isOk()`, `error()`                                                          |

Both objects support **dot notation** for accessing nested data.

**⚠️ Caution!** See the [Asserting files](#asserting-files) section to assert files sent with multi-part requests.

### assertCalled

The `assertCalled` asserts the given method name is called one time.
The `times` parameter is optional.

```php
->assertCalled('sendMessage', times: 1);
```

### assertReply

The `assertReply` asserts the given method name is called in the index history.
The `expected` and `index` parameters are optionals.

```php
->assertReply('sendMessage', expected: ['text' => 'foo'], index: 0);
```

**⚠️ Caution!** See the [Asserting files](#asserting-files) section to assert files sent with multi-part requests.

**Test**

```php
$this
    ->bot
    ->hearText('foo')
    ->reply()
    ->assertReply('sendMessage', ['text' => 'bar'], 0);
    ->assertReply('sendMessage', ['text' => 'baz'], 1);
```

**Handler**

```php
$bot->onText('foo', function (Nutgram $bot) {
    $bot->sendMessage('bar');
    $bot->sendMessage('baz');
});
```

### assertReplyMessage

The `assertReplyMessage` asserts the given data exists in the `message` attribute.
The `index` and `forceMethod` parameters are optionals.

```php
->assertReplyMessage(['text' => 'bar'], index: 0, forceMethod:'sendMessage');
```

**⚠️ Caution!** See the [Asserting files](#asserting-files) section to assert files sent with multi-part requests.

### assertReplyText

The `assertReplyText` asserts the given value is equal to the `message->text` attribute.
The `index` parameter is optional.

```php
->assertReplyText('bar', index: 0);
```

### assertActiveConversation

The `assertActiveConversation` asserts there is an active conversation.
The parameters `userId` and `chatId` are optionals.

```php
->assertActiveConversation(userId: 123 , chatId: 321);
```

> **Caution**: You must use the `willStartConversation()` method to use this assertion without parameters.

### assertNoConversation

The `assertNoConversation` asserts there is no active conversation.
The parameters `userId` and `chatId` are optionals.

```php
->assertNoConversation(userId: 123 , chatId: 321);
```

> **Caution**: You must use the `willStartConversation()` method to use this assertion without parameters.

### assertNoReply

The `assertNoReply` asserts there is no reply.

```php
->assertNoReply();
```

### assertSequence

The `assertSequence` asserts the given method names are called in the index history.

```php
->assertSequence(
    fn (FakeNutgram $x) => $x->assertReplyText('foo'), // index: 0
    fn (FakeNutgram $x) => $x->assertReplyText('bar'), // index: 1
    fn (FakeNutgram $x) => $x->assertReplyText('baz'), // index: 2
);
```

## Asserting files

When you send a file **as resource** via the following methods:
`sendPhoto`, `sendAudio`, `sendDocument`, `sendVideo`, `sendAnimation`, `sendVoice`, `sendVideoNote` or `sendSticker`,
Nutgram will use a multi-part request.

With a multi-part request, the assertions [`assertRaw`](#assertraw), [`assertReply`](#assertreply),
[`assertReplyMessage`](#assertreplymessage) will have an [`OutgoingResource`](#outgoingresource) object instead of a `resource`
in the field containing the file.

### Example

To assert files you must use the `assertRaw` assertion,
see the example below:

**Test**

```php
$this
    ->bot
    ->hearText('foo')
    ->reply()
    ->assertReply('sendDocument', [
        //'document' => ??? We can't assert `document` field here because is an OutgoingResource
        'caption' => 'my caption',
        'parse_mode' => ParseMode::HTML,
    ])
    ->assertRaw(function (RequestData $request) {
        /** @var OutgoingResource $document */
        $document = $request->file('document');
    
        //check size
        return $document->getSize() <= 123456;
    });
```

**Handler**

```php
$bot->onText('foo', function (Nutgram $bot) {
    $file = fopen('image.jpg', 'r');
    $bot->sendDocument(
        document: InputFile::make(file, 'name.jpg'),
        caption: 'my caption',
        parse_mode: ParseMode::HTML,
    ]);
    fclose($file);
});
```

### OutgoingResource

This object is a wrapper from an outgoing resource and provide the following methods:

| Method        | Type              | Description                     |
| :------------ | :---------------- | :------------------------------ |
| `getName()`   | `?string`         | Returns the file name.          |
| `getMime()`   | `string`          | Returns the MIME content type.  |
| `getSize()`   | `?int`            | Returns the file size in bytes. |
| `getStream()` | `StreamInterface` | Returns the resource.           |
