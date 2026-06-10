import * as fs from "fs/promises";
import { buildAccessLogChain } from "./chain/chains/AccessLogChain";
import { buildTransactionChain } from "./chain/chains/TransactionChain";
import { buildSystemErrorChain } from "./chain/chains/SystemErrorChain";
import { ProcessingMediator } from "./mediator/ProcessingMediator";
import { AccessLogWriter } from "./mediator/writers/AccessLogWriter";
import { TransactionWriter } from "./mediator/writers/TransactionWriter";
import { ErrorLogWriter } from "./mediator/writers/ErrorLogWriter";
import { RejectedWriter } from "./mediator/writers/RejectedWriter";
import { DataRecord } from "./models/DataRecord";

const handlerMap = {
  access_log: buildAccessLogChain,
  transaction: buildTransactionChain,
  system_error: buildSystemErrorChain,
};

async function main() {
  // зчитування даних
  const raw = await fs.readFile("src/data/records.json", "utf-8");
  const records: DataRecord[] = JSON.parse(raw);

  // створення mediator
  const mediator = new ProcessingMediator(
    new AccessLogWriter(),
    new TransactionWriter(),
    new ErrorLogWriter(),
    new RejectedWriter()
  );

  let processed = 0;
  let rejected = 0;

  // цикл по records
  for (const record of records) {
    const buildChain = handlerMap[record?.type as keyof typeof handlerMap];
    if (!buildChain) {
      mediator.onRejected(record, `Unknown record type '${record?.type}'`);
      rejected++;
      continue;
    }

    try {
      const chain = buildChain();
      const result = chain.handle(record);
      mediator.onSuccess(result);
      processed++;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      mediator.onRejected(record, message);
      rejected++;
    }
  }

  // фінальний запис
  await mediator.finalize();

  // зведений звіт
  console.log(`[INFO] Завантажено записів: ${records.length}`);
  console.log(`[INFO] Успішно оброблено: ${processed}`);
  console.log(`[WARN] Відхилено з помилками: ${rejected}`);
  console.log(`[INFO] Звіт збережено у директорії src/output/`);
}

main();
