import { parse } from "csv-parse/sync";
import fs from "fs-extra";
import dotenv from "dotenv";

dotenv.config();

const URL = process.env.SIMILARBOOKS_URL;

if (!URL) {
	throw new Error("Missing WORDS_URL in environment variables.");
}

interface SimilarRow {
	slug: string;
	recSlug: string;
	rank: number;
	description: string;
}

interface SimilarItem {
	slug: string;
	recSlug: string;
	rank: number;
	description: string;
}

async function fetchSheet(): Promise<SimilarRow[]> {
	const res = await fetch(URL as string);
	if (!res.ok) {
		throw new Error(`Failed to fetch sheet: ${res.status}`);
	}
	const text = await res.text();
	return parse(text, { columns: true, skip_empty_lines: true }) as SimilarRow[];
}

export async function runSimilarBooksExport(): Promise<void> {
	const rows = await fetchSheet();

	const out: any = {};
	for (const r of rows) {
		if (!r.slug || !r.recSlug) continue;
		(out[r.slug] ??= []).push({
			recSlug: r.recSlug,
			rank: Number(r.rank) || 999,
			description: r.description || "",
		});
	}
	for (const k in out) out[k].sort((a: any, b: any) => a.rank - b.rank);

	fs.writeFileSync("src/_data/similarBooks.json", JSON.stringify(out, null, 2));
	console.log(`Exported ${out.length} similar books.`);
}

runSimilarBooksExport().catch((err) => {
	console.error(err);
	process.exit(1);
});
