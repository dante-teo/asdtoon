import { Readable } from "node:stream";
import { spec } from "node:test/reporters";

export default async function* report(events) {
  let executed = false;
  async function* observe() {
    for await (const event of events) {
      const { type, data } = event;
      if (
        (type === "test:pass" || type === "test:fail") &&
        data.entryFile &&
        data.details.type === "test" &&
        !data.skip &&
        !data.todo
      )
        executed = true;
      yield event;
    }
  }
  yield* Readable.from(observe()).pipe(new spec());
  if (!executed) {
    process.exitCode = 1;
    yield "No matching test cases executed.\n";
  }
}
