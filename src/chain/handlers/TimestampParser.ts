import { AbstractHandler } from "../AbstractHandler";
import { DataRecord } from "../../models/DataRecord";

export class TimestampParser extends AbstractHandler {
  protected process(record: DataRecord): DataRecord {
    if (!record.timestamp || isNaN(new Date(record.timestamp).getTime())) {
      throw new Error("Invalid or missing timestamp");
    }
    return record;
  }
}
