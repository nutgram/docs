---
name: nutgram-upgrade
description: Upgrades PHP projects from Nutgram 4.x to 5.x (nutgram/nutgram 5, nutgram/laravel 2, nutgram/symfony-bundle 2) and fixes the breaking changes. Use when composer.json requires nutgram/nutgram ^4, nutgram/laravel ^1 or nutgram/symfony-bundle ^1, when asked to upgrade or migrate a Nutgram bot, or when code uses removed 4.x APIs such as registerCommand(), command classes that extend Command, Telegram types created with ::make(), deepLink(), beginThread() or FormDataParser.
---

# Upgrade Nutgram 4.x to 5.x

Work through the steps in order. For each one, search the code (`src/`, `app/`, `routes/`, `config/`, `tests/`) for the patterns, apply the change, and keep a list of what changed and what you could not verify, for the summary. The full guide is https://nutgram.dev/docs/upgrading/from-4.x-to-5.x.md.

If the project is on 3.x or older, apply https://nutgram.dev/docs/upgrading/from-3.x-to-4.x.md first.

## 1. Dependencies

- PHP 8.4 or later: update `"php"` in `composer.json`, and the PHP version of Docker images, CI and servers.
- Require `nutgram/nutgram:^5.0`. Laravel projects require `nutgram/laravel:^2.0` instead, Symfony projects `nutgram/symfony-bundle:^2.0`.
- Run `composer update "nutgram/*" --with-all-dependencies` and fix any dependency conflict before changing code.

## 2. Command classes

| Find | Change |
|---|---|
| `registerCommand(MyCommand::class)` | `$bot->onCommand('name', MyCommand::class)`: the command name moves from the class to the registration |
| `use SergiX44\Nutgram\Handlers\Type\Command;` and `extends Command` | `use SergiX44\Nutgram\Handlers\Type\Command\Command;` and `implements Command` |
| `protected string $command = '...'` | delete it; the name is the first argument of `onCommand()` |
| `protected ?string $description = '...'` | `public function description(): string\|array { return '...'; }`; an array maps language codes to descriptions, with `'*'` for every other language |
| `public function handle(Nutgram $bot)` in a command class | `public function __invoke(Nutgram $bot): void` |
| `isHidden` | delete it; a command without a description (no `Command` interface, no `->description()`) is not listed in the menu |

Command scopes go in a `scopes(): array` method of the `WithScopes` interface (`SergiX44\Nutgram\Handlers\Type\Command\WithScopes`), or in `->scope(...)` on the handler.

## 3. Telegram types

- `::make(` on Telegram types (`InlineKeyboardMarkup::make()`, `InlineKeyboardButton::make(...)`, `InputTextMessageContent::make(...)`...) becomes `new` with the same arguments. `InputFile::make()`, `User::make()` and `Chat::make()` still exist, but `User::make()` and `Chat::make()` take fewer arguments: the fields up to `added_to_attachment_menu` (`User`) and `is_direct_messages` (`Chat`). Remove the others, such as `can_join_groups:` or `photo:`.
- `InputFile::make(resource: ...)` becomes `InputFile::make(stream: ...)`.
- `getChat()` returns a `ChatFullInfo` instead of a `Chat`.
- `$callbackQuery->message`, `$message->pinned_message`, and `poll_message` of `PollOptionAdded` and `PollOptionDeleted` are now `MaybeInaccessibleMessage`: check that they are a `Message` before using message-only fields.
- Removed with the Telegram Bot API changes, replace them:
  - `Message` fields `forward_from`, `forward_from_chat`, `forward_from_message_id`, `forward_signature`, `forward_sender_name`, `forward_date`: use `forward_origin`;
  - `Message::user_shared` and the class `UserShared`: use `users_shared`; `UsersShared::user_ids`: use `users`;
  - `KeyboardButton::request_user` and the class `KeyboardButtonRequestUser`: use `request_users` and `KeyboardButtonRequestUsers`;
  - `InputTextMessageContent::disable_web_page_preview`: use `link_preview_options`;
  - `InlineQueryResultArticle::hide_url`: removed;
  - `StickerSet::is_animated` and `is_video`, and the `sticker_format` parameter of `createNewStickerSet()`: the format is now set on each sticker.

## 4. Special handlers

`fallback()`, `fallbackOn()`, `onException()`, `onApiError()`, `registerApiException()`, `beforeApiRequest()` and `afterApiRequest()` return `void`. Remove code that stores their return value or chains calls on it.

## 5. Conversations

- `begin($bot, $userId, $chatId, $data)` with positional arguments: a `threadId` parameter now comes before `data`. Use `begin($bot, $userId, $chatId, null, $data)`, or named arguments.
- `beginThread($bot, $userId, $chatId, $threadId)` becomes `begin($bot, $userId, $chatId, $threadId)`.
- `$this->getChatId()` and `$this->getUserId()` in conversations are removed: use `$bot->chatId()` and `$bot->userId()`, or omit `chat_id`, since methods already target the conversation's chat.

## 6. Running mode, configuration and helpers

- `new Webhook(...)` with positional arguments: the parameters are now `(?string $secretToken = null, ?Closure $getToken = null)`. Pass the secret token first, or by name.
- `new Configuration(botId: ...)`: remove `botId`. `$bot->getBotId()` now reads the id from the token.
- `deepLink()` is renamed `deep_link()` (`use function SergiX44\Nutgram\Support\deep_link;`).
- `withProgress()` callbacks: the `Progress` class moved from `SergiX44\Nutgram\Telegram\Progress` to `SergiX44\Nutgram\Support\Progress\Progress` (update imports and type hints); `downloadedBytes` and `uploadedBytes` become `currentBytes`, `totalDownloadBytes` and `totalUploadBytes` become `totalBytes`, `downloadPercentage()` and `uploadPercentage()` become `percentage()`; `$progress->type` is `ProgressType::Download` or `ProgressType::Upload`.
- `OutgoingResource`: `getTmpResource()` becomes `getStream()`, `getType()` becomes `getMime()`, `getError()` is removed.

## 7. Tests

- `FormDataParser::parse($request)` is removed: `assertRaw()` passes a `RequestData` object instead, with `$request->get('caption')` and `$request->file('photo')`.
- `assertRaw()` callbacks can now return `void` and assert inside; callbacks that return a bool still work.
- `Type::make()` calls in tests follow step 3.

## 8. Verify

1. Search again for every pattern above: nothing should be left.
2. Run the project's static analysis (PHPStan, Psalm): removed methods and properties show up there.
3. Run the test suite and fix the failures. If the bot has no tests, add a few for the main commands (see the `nutgram-testing` skill).
4. Ask the user to start the bot (`php artisan nutgram:run` or the project's polling script) and try the main commands, and after the deploy to check the webhook with `nutgram:hook:info`. Polling runs until stopped, so don't start it yourself.

Summarize what changed, and list anything you could not verify.
