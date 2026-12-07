# Avtovozom Mobile App

React Native (Expo) приложение для iOS и Android. Потребляет API avtovozom.com.

## Быстрый старт

```bash
cp .env.example .env
npm install
npm start
```

Укажите `EXPO_PUBLIC_API_URL` (локально `http://localhost:8000`, прод `https://api.avtovozom.com`).

## Android-эмулятор (первый запуск)

`npm run android` открывает проект **через Expo Go** — это отдельное приложение-песочница на эмуляторе.

### Шаг 1 — установить Expo Go на эмулятор (один раз)

1. Запустите эмулятор (Pixel_7 и т.п.) в Android Studio
2. Скачайте APK для SDK 52: https://expo.dev/go?device=false&platform=android&sdkVersion=52
3. Перетащите `.apk` файл в окно эмулятора → установится Expo Go

*Альтернатива:* Play Store на эмуляторе → найти «Expo Go» → установить.

### Шаг 2 — запустить проект

```bash
npm run android
```

Если видите `Network connection is unreliable` — сеть до expo.dev недоступна. После установки Expo Go используйте:

```bash
npm run android:offline
```

### Без Expo Go (нативная сборка)

Дольше (5–15 мин первый раз), но не нужен Expo Go:

```bash
npm run android:dev
```

## Скрипты

- `npm start` — Expo dev server
- `npm run ios` / `npm run android` — симулятор/эмулятор (нужен Expo Go на Android)
- `npm run android:dev` — нативная сборка без Expo Go
- `npm run android:offline` — если сеть до expo.dev недоступна
- `npx tsc --noEmit` — проверка типов

## EAS Build (сторы)

1. `npm install -g eas-cli && eas login`
2. `eas init` — привязать проект, записать `EAS_PROJECT_ID` в `.env`
3. Сборки:
   - `eas build --profile development --platform ios`
   - `eas build --profile preview --platform all`
   - `eas build --profile production --platform all`
4. `eas submit --profile production --platform all`

## Bundle IDs

- iOS: `com.avtovozom.app`
- Android: `com.avtovozom.app`

## Публикация в сторы — чеклист

- [ ] Apple Developer Program + Google Play Console аккаунты
- [ ] Иконка 1024×1024 и adaptive icon (уже в `assets/images/`)
- [ ] Splash `#0f172a` (настроен в `app.config.ts`)
- [ ] Privacy Policy URL: https://avtovozom.com/privacy
- [ ] Скриншоты: iPhone 6.7" и 5.5", Android phone
- [ ] TestFlight internal testing → production review
- [ ] Google Play internal track → production
- [ ] FCM credentials в EAS для Android push
- [ ] APNs key в EAS для iOS push
- [ ] `EXPO_ACCESS_TOKEN` на backend для отправки push

## Структура

- `app/` — Expo Router экраны
- `src/api/` — REST клиент
- `src/auth/` — JWT, secure storage, биометрия
- `src/components/` — UI компоненты
- `src/notifications/` — push и deep links

## Функции

Каталог, фильтры, карточка авто, избранное, авторизация, заявки, чаты, dealer-офферы, калькулятор, FAQ, лендинги доставки, push-уведомления.

Админка/staff **не включена** — только пользовательские сценарии.
