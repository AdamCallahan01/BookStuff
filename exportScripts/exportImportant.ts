import { runBookExport } from "./bookExportScript.ts";
import { runSimilarBooksExport } from "./exportSimilarBooks.ts";
import { runTriviaExport } from "./triviaExportScript.ts";

async function run(): Promise<void> {
	console.log("Running book export...");
	await runBookExport();

	console.log("Running trivia export...");
	await runTriviaExport();

	console.log("Running similar books export...");
	await runTriviaExport();

	console.log("All exports complete.");
	await runSimilarBooksExport();
}
run().catch((err) => {
	console.error(err);
	process.exit(1);
});
