import type {
  FullResult,
  Reporter,
  TestCase,
  TestError,
  TestResult,
  TestStep,
} from "@playwright/test/reporter";

/**
 * Prints what the run did in plain lines, and nothing a page said.
 *
 * The repository is public, so its Actions logs are too. Playwright's own reporters print an
 * error's call log, which quotes the element it found ("resolved to <h1>…</h1>") — Beth's chart
 * names, from the preview copy of her data. So this prints each step's title, the test's
 * notices, and only the first line of an error: the test writes its own failures as one plain
 * sentence, and a Playwright assertion's first line names the check, not the page.
 */
export default class PlainReporter implements Reporter {
  printsToStdio(): boolean {
    return true;
  }

  onStepEnd(_test: TestCase, _result: TestResult, step: TestStep): void {
    if (step.category !== "test.step") return;
    console.log(`${step.error ? "✗" : "✓"} ${step.title}`);
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    for (const note of test.annotations) {
      if (note.description) console.log(`note: ${note.description}`);
    }
    for (const error of result.errors) console.log(`error: ${firstLine(error)}`);
    console.log(`${test.title}: ${result.status}`);
  }

  onError(error: TestError): void {
    console.log(`error: ${firstLine(error)}`);
  }

  // Swallowed on purpose: nothing the page or the browser writes reaches the log.
  onStdOut(): void {}
  onStdErr(): void {}

  onEnd(result: FullResult): void {
    console.log(`click-through: ${result.status}`);
  }
}

function firstLine(error: TestError): string {
  const text = error.message ?? (error.value !== undefined ? String(error.value) : "unknown error");
  // Strips the terminal colour codes Playwright adds.
  const plain = text.replace(/\u001b\[[0-9;]*m/g, "");
  return plain.split("\n")[0].replace(/^Error:\s*/, "");
}
