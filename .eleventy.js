import markdownIt from "markdown-it";
import Image from "@11ty/eleventy-img";
import fs from "fs";
import path from "path";

import { bookByTitle } from "./src/_utils/bookByTitle.js";

export default function (eleventyConfig) {
	//For github build
	eleventyConfig.addPassthroughCopy("CNAME");

	eleventyConfig.addCollection("books", (collectionApi) => collectionApi.getFilteredByGlob("files/books/*.md"));

	eleventyConfig.addCollection("reads", (collectionApi) => collectionApi.getFilteredByGlob("files/reads/*.md"));

	eleventyConfig.addCollection("summaries", (collectionApi) => collectionApi.getFilteredByGlob("files/summaries/*.md"));

	// Series collection for sorting
	function getAllSeries(book) {
		const primary = book.data.series;
		const secondary = book.data.otherSeries;

		const result = [];

		if (primary) result.push(primary);

		if (secondary) {
			if (Array.isArray(secondary)) {
				result.push(...secondary);
			} else {
				result.push(secondary);
			}
		}

		return result;
	}

	// All Series collection
	eleventyConfig.addCollection("series", function (collectionApi) {
		const books = collectionApi.getFilteredByGlob("files/books/*.md");

		const seriesMap = new Map();

		books.forEach((book) => {
			const seriesList = getAllSeries(book);

			seriesList.forEach((seriesName) => {
				if (!seriesName) return;

				if (!seriesMap.has(seriesName)) {
					seriesMap.set(seriesName, {
						name: seriesName,
						books: [],
						totalScore: 0,
						scoredCount: 0,
						pages: 0,
						totalCount: 0,
					});
				}

				const entry = seriesMap.get(seriesName);

				entry.books.push(book);

				// score aggregation
				if (typeof book.data.averageScore === "number") {
					entry.totalScore += book.data.averageScore;
					entry.scoredCount++;
				}

				if (typeof book.data.pages === "number") {
					entry.pages += book.data.pages;
					entry.totalCount++;
				}
			});
		});

		return Array.from(seriesMap.values()).map((series) => {
			const avg = series.scoredCount > 0 ? series.totalScore / series.scoredCount : null;

			const avgPages = series.totalCount > 0 ? series.pages / series.totalCount : null;

			return {
				name: series.name,
				books: series.books.sort((a, b) => (a.data.seriesOrder || 0) - (b.data.seriesOrder || 0)),
				count: series.books.length,
				averageScore: avg ? Number(avg.toFixed(2)) : null,
				pages: series.pages,
				avgPages: avgPages ? Number(avgPages.toFixed(2)) : null,
			};
		});
	});

	//Author collection
	eleventyConfig.addCollection("authors", function (collectionApi) {
		const books = collectionApi.getFilteredByGlob("files/books/*.md");

		const authorsMap = new Map();

		books.forEach((book) => {
			const authorName = book.data.author;

			if (!authorName) return;

			if (!authorsMap.has(authorName)) {
				authorsMap.set(authorName, {
					name: authorName,
					books: [],
					totalScore: 0,
					scoredCount: 0,
					pages: 0,
					totalCount: 0,
				});
			}

			const entry = authorsMap.get(authorName);

			entry.books.push(book);

			// score aggregation
			if (typeof book.data.averageScore === "number") {
				entry.totalScore += book.data.averageScore;
				entry.scoredCount++;
			}

			if (typeof book.data.pages === "number") {
				entry.pages += book.data.pages;
				entry.totalCount++;
			}
		});

		return Array.from(authorsMap.values()).map((author) => {
			const avg = author.scoredCount > 0 ? author.totalScore / author.scoredCount : null;

			const avgPages = author.totalCount > 0 ? author.pages / author.totalCount : null;

			return {
				name: author.name,
				books: author.books,
				count: author.books.length,
				averageScore: avg ? Number(avg.toFixed(2)) : null,
				pages: author.pages,
				avgPages: avgPages ? Number(avgPages.toFixed(2)) : null,
			};
		});
	});

	// Genre Collection
	function getAllGenres(book) {
		const primary = book.data.genre;
		const secondary = book.data.subgenre;

		const result = [];

		if (primary) result.push(primary);

		if (secondary) {
			if (Array.isArray(secondary)) {
				result.push(...secondary);
			} else {
				result.push(secondary);
			}
		}

		return result;
	}

	// Genre + subgenre collection
	eleventyConfig.addCollection("genres", function (collectionApi) {
		const books = collectionApi.getFilteredByGlob("files/books/*.md");

		const genreMap = new Map();

		books.forEach((book) => {
			const genreList = getAllGenres(book);

			genreList.forEach((genreName) => {
				if (!genreName) return;

				if (!genreMap.has(genreName)) {
					genreMap.set(genreName, {
						name: genreName,
					});
				}

				const entry = genreMap.get(genreName);
			});
		});

		return Array.from(genreMap.values()).map((genre) => {
			return {
				name: genre.name,
			};
		});
	});

	eleventyConfig.addPassthroughCopy("files/covers");

	//Favicon
	eleventyConfig.addPassthroughCopy("files/other");

	eleventyConfig.addPassthroughCopy({ "src/css": "css" });

	eleventyConfig.addPassthroughCopy({ "src/js": "js" });

	eleventyConfig.addPassthroughCopy({ "src/robots.txt": "robots.txt" });

	// Trivia Filter
	eleventyConfig.addFilter("triviaForBook", (trivia, title, author) =>
		trivia.filter((t) => t.title === title && t.author === author),
	);

	// Similar books filter
	// eleventyConfig.addFilter("recommendationsForBook", (recs, bookSlug, books) => {
	// 	const list = recs?.[bookSlug];
	// 	if (!Array.isArray(list) || !list.length) return [];

	// 	const bySlug = new Map();
	// 	for (const b of books) {
	// 		if (b.data.bookSlug) bySlug.set(b.data.bookSlug, b);
	// 	}

	// 	return [...list]
	// 		.sort((a, b) => (Number(a.rank) || 999) - (Number(b.rank) || 999))
	// 		.map((r) => {
	// 			const book = bySlug.get(r.recSlug);
	// 			if (!book) {
	// 				console.warn(`[recs] "${bookSlug}" -> no book with bookSlug "${r.recSlug}"`);
	// 				return null;
	// 			}
	// 			return { book, description: r.description || "" };
	// 		})
	// 		.filter(Boolean);
	// });

	// Recommendations filter (own recs first, then inherit from the series)
	eleventyConfig.addFilter("recommendationsForBook", (recs, bookSlug, books) => {
		if (!recs || !Array.isArray(books)) return [];

		const bySlug = new Map();
		for (const b of books) {
			if (b.data.bookSlug) bySlug.set(b.data.bookSlug, b);
		}

		const hasRecs = (slug) => Array.isArray(recs[slug]) && recs[slug].length > 0;

		// A book with its own recs always uses them
		let sourceSlug = hasRecs(bookSlug) ? bookSlug : null;

		// Otherwise borrow from another book in the same series
		if (!sourceSlug) {
			const series = bySlug.get(bookSlug)?.data.series;

			if (series && series !== "N/A") {
				const seriesNum = (b) => {
					const n = Number(b.data.seriesNumber);
					return Number.isFinite(n) ? n : Infinity;
				};

				const donor = books
					.filter((b) => b.data.series === series && hasRecs(b.data.bookSlug))
					.sort((a, b) => seriesNum(a) - seriesNum(b))[0];

				if (donor) sourceSlug = donor.data.bookSlug;
			}
		}

		if (!sourceSlug) return [];

		return [...recs[sourceSlug]]
			.sort((a, b) => (Number(a.rank) || 999) - (Number(b.rank) || 999))
			.filter((r) => r.recSlug !== bookSlug) // never recommend a book to itself
			.map((r) => {
				const book = bySlug.get(r.recSlug);
				if (!book) {
					console.warn(`[recs] "${sourceSlug}" -> no book with bookSlug "${r.recSlug}"`);
					return null;
				}
				return { book, description: r.description || "" };
			})
			.filter(Boolean);
	});

	// Truthy filter
	eleventyConfig.addFilter("filterTruthy", function (collection, attribute) {
		if (!Array.isArray(collection)) return [];
		return collection.filter((item) => !!item?.data?.[attribute]);
	});

	// Opposite of truthy
	eleventyConfig.addFilter("filterNotTruthy", function (collection, attribute) {
		if (!Array.isArray(collection)) return [];
		return collection.filter((item) => !item?.data?.[attribute]);
	});

	// Date read filter
	eleventyConfig.addFilter("sortByLatestReadDesc", function (books, reads) {
		if (!Array.isArray(books)) return [];

		const parseDateFinished = (dateStr) => {
			if (!dateStr) return null;

			// Expecting MM/DD/YYYY
			const parts = dateStr.split("/");
			if (parts.length !== 3) return null;

			const [month, day, year] = parts.map(Number);
			return new Date(year, month - 1, day).getTime();
		};

		const getTimestamp = (read) => {
			if (!read?.data) return 0;

			// Priority 1: dateFinished
			const finished = parseDateFinished(read.data.dateFinished);
			if (finished) return finished;

			// Priority 2: yearRead
			if (read.data.yearRead) {
				return new Date(Number(read.data.yearRead), 0, 1).getTime();
			}

			return 0;
		};

		const getLatestForBook = (book) => {
			if (!Array.isArray(book?.data?.readSlugs)) return 0;

			const timestamps = book.data.readSlugs.map((slug) => {
				const match = reads.find((r) => r.data.readSlug === slug);
				return getTimestamp(match);
			});

			return timestamps.length ? Math.max(...timestamps) : 0;
		};

		return [...books].sort((a, b) => {
			return getLatestForBook(b) - getLatestForBook(a);
		});
	});

	// Title Filter
	eleventyConfig.addFilter("bookByTitle", bookByTitle);

	// Series filter
	eleventyConfig.addFilter("booksBySeries", function (series, books) {
		return books
			.filter((b) => b.data.series && (b.data.series === series || b.data.otherSeries === series))
			.sort((a, b) => {
				return Number(a.data.seriesNumber) - Number(b.data.seriesNumber);
			});
	});

	// Author filter
	eleventyConfig.addFilter("booksByAuthor", function (book, books) {
		return books.filter((b) => {
			const sameAuthor = b.data.author === book.author;
			const differentTitle = b.data.title !== book.title;
			const validSeries = book.series === "N/A" || b.data.series !== book.series;

			return sameAuthor && differentTitle && validSeries;
		});
	});

	// Genre filter
	eleventyConfig.addFilter("booksByGenre", function (book, books) {
		return books.filter((b) => {
			const sameGenre = b.data.genre && (b.data.genre === book.genre || b.data.subgenre === book.genre);
			const differentTitle = b.data.title !== book.title;
			const validSeries = book.series === "N/A" || b.data.series !== book.series;

			return sameGenre && differentTitle && validSeries;
		});
	});

	// subgenre filter
	eleventyConfig.addFilter("booksBySubgenre", function (book, books) {
		return books.filter((b) => {
			const sameGenre = b.data.subgenre && (b.data.genre === book.subgenre || b.data.subgenre === book.subgenre);
			const differentTitle = b.data.title !== book.title;
			const validSeries = book.series === "N/A" || b.data.series !== book.series;

			return sameGenre && differentTitle && validSeries;
		});
	});

	// Random item filter
	eleventyConfig.addFilter("randomItem", function (items) {
		if (!items || !items.length) return null;
		return items[Math.floor(Math.random() * items.length)];
	});

	// Year filter
	eleventyConfig.addFilter("year", function () {
		return new Date().getFullYear();
	});

	//Used by randomBook.njk
	eleventyConfig.addFilter("bookClientData", function (books) {
		return books.map((book) => ({
			title: book.data.title,
			url: book.url,
			averageScore: book.data.averageScore || null,
			coverSlug: book.data.coverSlug,
			author: book.data.author,
			hasScore: book.data.hasScore,
			readCount: book.data.readCount,
		}));
	});

	// Keeps newlines in summaries correct
	eleventyConfig.setLibrary(
		"md",
		markdownIt({
			breaks: true,
		}),
	);

	eleventyConfig.addFilter("numberFormat", (value) => {
		const num = Number(value);
		return isNaN(num) ? value : num.toLocaleString("en-US");
	});

	eleventyConfig.addFilter("groupTrivia", function (data) {
		const grouped = {};

		data.forEach((item) => {
			if (!grouped[item.series]) grouped[item.series] = {};
			if (!grouped[item.series][item.title]) grouped[item.series][item.title] = [];
			grouped[item.series][item.title].push(item);
		});

		return grouped;
	});

	eleventyConfig.addFilter("toJson", (value) => JSON.stringify(value ?? null));

	// Better image processing
	// Module-level, shared between addGlobalData and the shortcode
	let coverMetaGlobal = {};
	eleventyConfig.addGlobalData("coverMeta", async () => {
		const coverDir = "./files/covers/";
		const result = {};
		if (!fs.existsSync(coverDir)) return result;

		const files = fs.readdirSync(coverDir).filter((f) => /\.(jpe?g|png)$/i.test(f));

		await Promise.all(
			files.map(async (file) => {
				const slug = path.basename(file, path.extname(file));
				const src = path.join(coverDir, file);
				try {
					const metadata = await Image(src, {
						widths: [200, 400],
						formats: ["avif", "webp", "jpeg"],
						outputDir: "./_site/files/covers/optimized/",
						urlPath: "/files/covers/optimized/",
						filenameFormat: (_id, _src, width, format) => `${slug}-${width}.${format}`,
					});
					const jpegs = metadata.jpeg;
					result[slug] = {
						small: jpegs[0].width,
						large: jpegs[jpegs.length - 1].width, // actual largest, not assumed
					};
				} catch (e) {
					console.warn(`[coverMeta] Skipping ${slug}: ${e.message}`);
				}
			}),
		);

		coverMetaGlobal = result; // also populate the sync-accessible copy
		return result;
	});

	// Get optimized cover
	function renderCoverPicture(coverSlug, alt, coverMetaGlobal) {
		const meta = coverMetaGlobal[coverSlug];
		if (!meta) {
			console.warn(`[bookCover] No meta for: ${coverSlug}`);
			return "";
		}
		const { small, large } = meta;
		return `<picture>
    <source type="image/avif" srcset="/files/covers/optimized/${coverSlug}-${small}.avif ${small}w, /files/covers/optimized/${coverSlug}-${large}.avif ${large}w" sizes="200px">
    <source type="image/webp" srcset="/files/covers/optimized/${coverSlug}-${small}.webp ${small}w, /files/covers/optimized/${coverSlug}-${large}.webp ${large}w" sizes="200px">
    <img
      src="/files/covers/optimized/${coverSlug}-${small}.jpeg"
      alt="${alt}"
      loading="lazy"
      decoding="async"
      class="book-cover"
    >
  </picture>`;
	}

	// Get book cover
	eleventyConfig.addShortcode("bookCover", function (coverSlug, title) {
		if (!coverSlug) return "";
		return renderCoverPicture(coverSlug, `${title} cover`, coverMetaGlobal);
	});

	// Series mosaics for lists
	eleventyConfig.addShortcode("seriesMosaic", function (curSeries) {
		if (!curSeries || !curSeries.length) return "";
		const n = Math.min(curSeries.length, 4);
		if (n === 0) return "";

		const img = (i) => {
			const { coverSlug, title } = curSeries[i].data;
			if (!coverSlug) return "";
			return renderCoverPicture(coverSlug, `${title} cover`, coverMetaGlobal);
		};

		if (n === 1) {
			return `<div class="mosaic mosaic-1">${img(0)}</div>`;
		}
		if (n === 2) {
			return `<div class="mosaic mosaic-2">
      ${img(0)}
      ${img(1)}
    </div>`;
		}
		if (n === 3) {
			return `<div class="mosaic mosaic-3">
      <div class="mosaic-left">${img(0)}</div>
      <div class="mosaic-right">
        ${img(1)}
        ${img(2)}
      </div>
    </div>`;
		}
		// n === 4
		return `<div class="mosaic mosaic-4">
    ${img(0)}
    ${img(1)}
    ${img(2)}
    ${img(3)}
  </div>`;
	});

	// Remove JSON extra lines
	eleventyConfig.addTransform("jsonMinify", function (content, outputPath) {
		if (outputPath && outputPath.endsWith(".json")) {
			try {
				return JSON.stringify(JSON.parse(content));
			} catch (e) {
				console.warn(`[jsonMinify] Could not minify: ${outputPath}`);
				return content; // leave it alone if it won't parse
			}
		}
		return content;
	});

	return {
		dir: {
			input: ".",
			includes: "src/_includes",
			layouts: "src/_layouts",
			data: "src/_data",
			output: "_site",
		},
	};
}
