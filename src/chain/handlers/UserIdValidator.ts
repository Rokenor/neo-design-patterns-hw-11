import { AbstractHandler } from "../AbstractHandler";
import { AccessLogRecord } from "../../models/DataRecord";

export class UserIdValidator extends AbstractHandler {
  protected process(record: AccessLogRecord): AccessLogRecord {
    if (!record.userId || record.userId.trim().length === 0) {
      throw new Error("Invalid userId");
    }
    return record;
  }
}
