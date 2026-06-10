# Домашнє завдання до Теми Поведінкові патерни: Ланцюжок відповідальностей та Посередник

### Опис завдання

Мета домашнього завдання — закріпити знання поведінкових патернів, **Ланцюжок відповідальностей** та **Посередник**, у сценарії обробки даних наближеному до реальності.

Ви реалізуєте систему, яка приймає масив записів у форматі `JSON`, проводить їхню валідацію, обробку та зберігає результати у відповідні файли залежно від формату.

Ваша задача — реалізувати обробник вхідних записів у форматі `.json`, кожен з яких має поле `type` та специфічну структуру. Дані необхідно передати через ланцюг обробників, який виконує валідацію та підготовку до збереження. Залежно від типу, результат зберігається у відповідний файл через централізованого посередника. У разі помилки — запис фіксується у файл відхилених `rejected.jsonl`.

Тож весь процес організовано у два рівні:

- Ланцюжки відповідальності відповідають за обробку даних різних типів: `access_log`, `transaction`, `system_error`;
- Посередник централізує процес збереження та маршрутизації результатів: успішні та помилкові записи.

Це завдання моделює практичну утиліту, яка аналізує структуровані дані, фільтрує помилки та зберігає звіти у форматі `.json`, `.csv` та `.jsonl`.

## Завдання

Структура проєкту

```
/
├── data/
│   └── records.json                  # Вхідний файл з необробленими записами
├── chain/
│   ├── AbstractHandler.ts           # Базовий клас для ланцюга відповідальностей
│   ├── handlers/
│   │   ├── TimestampParser.ts       # Парсинг timestamp у формат ISO
│   │   ├── UserIdValidator.ts       # Перевірка коректності userId
│   │   ├── IpValidator.ts           # Перевірка валідності IP-адреси (IPv4)
│   │   ├── AmountParser.ts          # Парсинг числових значень amount
│   │   ├── CurrencyNormalizer.ts    # Нормалізація валютного поля (ISO-формат)
│   │   ├── LevelValidator.ts        # Валідація рівня помилки (error, warning, info)
│   │   └── MessageTrimmer.ts        # Обрізання пробілів у повідомленні
│   └── chains/
│       ├── AccessLogChain.ts        # Ланцюг обробки access_log
│       ├── TransactionChain.ts      # Ланцюг обробки transaction
│       └── SystemErrorChain.ts      # Ланцюг обробки system_error
├── mediator/
│   ├── ProcessingMediator.ts        # Центральний посередник для збереження результатів
│   └── writers/
│       ├── AccessLogWriter.ts       # Збереження access_log у CSV
│       ├── TransactionWriter.ts     # Збереження transaction у JSON
│       ├── ErrorLogWriter.ts        # Збереження system_error у JSONL
│       └── RejectedWriter.ts        # Відхилені записи з помилками у JSONL
├── output/                          # Директорія для вихідних файлів
├── models/
│   └── DataRecord.ts                # Структура одного запису
└── main.ts                          # Точка входу для запуску
```

Вхідні дані — файл `records.json` містить масив записів.

## Як реалізовано патерни

**Ланцюжок відповідальностей** — кожен крок валідації/перетворення це окремий обробник, що успадковує `AbstractHandler` і реалізує `process()` (повертає запис або кидає `Error`). Метод `setNext()` зв'язує обробники у ланцюг. Для кожного типу ланцюг збирається окремою фабрикою у `src/chain/chains/` (порядок важливий):

- `access_log`: `TimestampParser → UserIdValidator → IpValidator`
- `transaction`: `TimestampParser → AmountParser → CurrencyNormalizer`
- `system_error`: `TimestampParser → LevelValidator → MessageTrimmer`

**Посередник** — `ProcessingMediator` централізує збереження: `onSuccess()` за полем `type` обирає потрібний writer, `onRejected()` пише у `rejected.jsonl`, а `finalize()` наприкінці змушує всі writer-и записати файли на диск. Кожен writer відповідає за свій формат (`.json`, `.csv`, `.jsonl`).

## Як запускати проєкт

Потрібен Node.js 18+.

```bash
npm install        # встановити залежності
npm start          # або: npx ts-node src/main.ts
```

Результат — зведений звіт у консолі та оновлені файли в `src/output/`: `access_logs.json`, `transactions.csv`, `errors.jsonl`, `rejected.jsonl`.

## Як додати новий тип запису

1. Додати інтерфейс і розширити `RecordType` / `DataRecord` у `src/models/DataRecord.ts`.
2. За потреби створити нові обробники у `src/chain/handlers/` (успадкувати `AbstractHandler`).
3. Додати фабрику ланцюга у `src/chain/chains/`, зв'язавши обробники через `setNext()`.
4. Створити writer у `src/mediator/writers/` з методами `write()` і `finalize()`.
5. Передати writer у `ProcessingMediator`, додати у `writerMap` і виклик у `finalize()`.
6. Зареєструвати ланцюг у `handlerMap` у `src/main.ts`.
