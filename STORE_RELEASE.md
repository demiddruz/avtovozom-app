# Публикация в App Store и Google Play

Чеклист на запуск. Цель: **удобный заказ авто** → preview → TestFlight / Play internal → production.

## 0. Перед сборкой (код уже готов)

Проверить на устройстве / симуляторе:

- [ ] Каталог → карточка → **Получить расчёт** → заявка уходит
- [ ] Гость: FAB чата → подсказки → сообщение уходит
- [ ] Авторизованный: заявка открывает чат / «Мои заявки»
- [ ] Privacy / Terms / About / Contacts открываются из профиля
- [ ] `EXPO_PUBLIC_API_URL=https://api.avtovozom.com` в prod/preview профилях (`eas.json`)

Юридические URL для сторов:

- Privacy: https://avtovozom.com/privacy
- Terms: https://avtovozom.com/terms
- Support / Contacts: экран «Контакты» в приложении + https://avtovozom.com/contacts

## 1. Аккаунты

1. [Apple Developer Program](https://developer.apple.com/programs/) — $99/год
2. [Google Play Console](https://play.google.com/console) — единоразовый взнос

## 2. EAS проект

```bash
npm install -g eas-cli
eas login
cd /Users/vladislavgusynin/Documents/avtovozom-app
eas init   # записать projectId в .env как EAS_PROJECT_ID
```

В `.env`:

```bash
EXPO_PUBLIC_API_URL=https://api.avtovozom.com
EAS_PROJECT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

Проверка конфига:

```bash
eas whoami
eas project:info
```

## 3. Credentials для push

В [expo.dev](https://expo.dev) → проект → Credentials:

- **iOS**: APNs Key (.p8)
- **Android**: FCM / google-services.json

На backend: `EXPO_ACCESS_TOKEN` для отправки push через Expo API.

Миграция устройств (если ещё не на проде):

```bash
# backend/migrations/009_user_push_devices.sql
psql ... -f backend/migrations/009_user_push_devices.sql
```

## 4. Preview-сборка (internal testing)

```bash
# Обе платформы
npm run build:preview

# Или по отдельности
npm run build:preview:ios
npm run build:preview:android
```

Эквивалент:

```bash
eas build --profile preview --platform all
eas build --profile preview --platform ios
eas build --profile preview --platform android
```

После сборки:

- iOS → установить через Expo / TestFlight internal
- Android → скачать APK/AAB из eas.build и поставить на устройство

Smoke-тест на preview-билде с продовым API.

## 5. Production-сборка

```bash
npm run build:production
# или
eas build --profile production --platform all
```

## 6. Submit в сторы

Сначала заполнить `eas.json` → `submit.production`:

```json
"ios": {
  "appleId": "you@company.com",
  "ascAppId": "1234567890",
  "appleTeamId": "XXXXXXXXXX"
},
"android": {
  "serviceAccountKeyPath": "./google-play-service-account.json",
  "track": "internal"
}
```

```bash
npm run submit:ios
npm run submit:android
# или
eas submit --profile production --platform ios
eas submit --profile production --platform android
```

## 7. Метаданные сторов

| Поле | Значение |
|------|----------|
| Название | Avtovozom / Автовозом |
| Bundle ID | `com.avtovozom.app` |
| Категория | Shopping / Auto & Vehicles |
| Язык | Русский |
| Privacy Policy | https://avtovozom.com/privacy |
| Support URL | https://avtovozom.com/contacts |
| Описание | Импорт авто из Китая: каталог, расчёт под ключ, чат с менеджером |

Короткое описание (Play):

> Каталог авто из Китая, расчёт «под ключ» до Москвы и чат с менеджером — без регистрации для первого вопроса.

## 8. Скриншоты (минимум)

- iPhone 6.7" (1290×2796) — 3–5 шт.
- iPhone 5.5" (1242×2208) — 1–2 шт.
- Android phone (1080×1920) — 2–4 шт.

Рекомендуемые сцены:

1. Главная / каталог
2. Карточка авто (цена «под ключ»)
3. Заявка на расчёт
4. Гостевой чат с подсказками
5. Контакты / о компании

## 9. App Review notes (Apple)

Можно вставить в Notes for Review:

```
Приложение для подбора и заказа автомобилей из Китая.
Гость может: смотреть каталог, открыть чат (FAB внизу), оставить заявку на расчёт.
Логин не обязателен для первого контакта.
Тестовый аккаунт: [укажите email/пароль если нужен для заявок].
Privacy: https://avtovozom.com/privacy
Support: https://avtovozom.com/contacts
```

## 10. Порядок на неделю

| Шаг | Действие |
|-----|----------|
| 1 | Smoke-тест флоу заказа на симуляторе |
| 2 | `eas init` + `EAS_PROJECT_ID` |
| 3 | `npm run build:preview` |
| 4 | Скрины с preview-сборки |
| 5 | Заполнить submit credentials |
| 6 | `build:production` → TestFlight / Play internal |
| 7 | External / production review |
