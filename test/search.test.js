import assert from "node:assert/strict"
import test from "node:test"

import Bible from "../dist/index.js"

const testBible = {
    name: "Test Bible",
    metadata: {},
    books: [
        // English
        createBook(1, "Genesis"),
        createBook(2, "John"),
        createBook(3, "1 John"),
        createBook(4, "Judges", "Jdg"),
        createBook(5, "Jude", "Jud"),

        // Norwegian
        createBook(21, "Johannes"),
        createBook(22, "1 Johannes"),
        createBook(23, "Johannes' Åpenbaring"),

        // Portuguese
        createBook(31, "Jo"),
        createBook(32, "Joao"),

        // Korean
        createBook(41, "요한1서"),
        createBook(42, "요한2서"),
        createBook(43, "요한3서"),
        createBook(44, "창세기", "창"),
        createBook(45, "출애굽기", "출"),
        createBook(46, "시편", "시"),
        createBook(47, "요한복음", "요"),
        createBook(48, "고린도전서", "고전"),
        createBook(49, "욥기", "욥"),
        createBook(50, "마태복음", "마"),
        createBook(51, "말라기", "말"),

        // Russian
        createBook(61, "Левит"),
        createBook(62, "Малахия"),
        createBook(63, "От Матфея"),
        createBook(64, "От Марка"),
        createBook(65, "От Луки"),
        createBook(66, "От Иоанна"),
        createBook(67, "1 Иоанна"),
        createBook(68, "Откровение"),

        // German
        createBook(71, "1. Mose"),
        createBook(72, "2. Mose"),
        createBook(73, "Römer"),
        createBook(74, "Sprüche"),

        // French
        createBook(81, "Ésaïe"),
        createBook(82, "Cantique des Cantiques"),

        // Chinese
        createBook(91, "创世记"),
        createBook(92, "约翰一书"),
        createBook(93, "约翰二书"),

        // Arabic
        createBook(101, "التكوين"),
        createBook(102, "يوحنا"),
        createBook(103, "1 يوحنا")
    ]
}

test("book searches select the expected book", async () => {
    const helper = await Bible(testBible)
    const searches = [
        // English
        ["gen", 1],
        ["Genesis 1", 1],
        ["Genesis 1:1", 1, 1],
        ["1 Joh", 0],
        ["Jdg", 4],
        ["Jud", 5],
        ["Judg", 4],
        ["Jude", 5],

        // Norwegian
        ["Johannes Å", 23],
        ["Johannes Åpenbaring 1", 23, 1],

        // Portuguese
        ["Jo 1", 31, 1],

        // Korean
        ["요한1서 1:9", 41, 1, [9]],
        ["요한2서 1:9", 42, 1, [9]],
        ["요한3서 1:9", 43, 1, [9]],
        ["요3:10", 47, 3, [10]],
        ["고전10:4-7", 48, 10, [4, 5, 6, 7]],
        ["창 1장 1절", 44, 1, [1]],
        ["시 10편", 46, 10],
        ["ㅇㅎㅂㅇ 3:10", 47, 3, [10]],
        ["출애굽기 10:3", 45, 10, [3]],
        ["요", 47],
        ["마", 50],

        // Russian
        ["От", 0],
        ["От ", 0],
        ["От М", 0],
        ["От Мат", 63],
        ["От Л", 65],
        ["Ма", 0],
        ["Мар", 64],
        ["Мат", 63],
        ["Мал", 62],
        ["Л", 0],
        ["Лу", 65],
        ["Ле", 61],
        ["Иоанна", 66],
        ["Иоа", 66],
        ["Луки 1:1", 65, 1, [1]],
        ["Иоанна 1:1", 66, 1, [1]],
        ["1 Ио", 67],
        ["1 Иоанна 1:1", 67, 1, [1]],

        // German
        ["1. Mose 1:1", 71, 1, [1]],
        ["1 Mose", 71],
        ["2. Mos", 72],
        ["Romer", 73],
        ["Spruche 1:1", 74, 1, [1]],

        // French
        ["Esaie", 81],
        ["Cantique 1:1", 82, 1, [1]],

        // Chinese
        ["创世记 1:1", 91, 1, [1]],
        ["约翰一", 92],
        ["约翰二", 93],

        // Arabic
        ["التكوين 1:1", 101, 1, [1]],
        ["يوحنا", 102],
        ["1 يوحنا 1:1", 103, 1, [1]]
    ]

    for (const [search, expectedBook, expectedChapter, expectedVerses] of searches) {
        const result = helper.bookSearch(search)
        assert.equal(result.book, expectedBook, search)
        if (expectedChapter) assert.equal(result.chapter, expectedChapter, search)
        if (expectedVerses) assert.deepEqual(result.verses, expectedVerses, search)
    }

    // Populate generated book abbreviations and verify they contain no whitespace.
    for (const book of helper.getBooksData()) {
        assert.ok(book.abbreviation && !/\s/.test(book.abbreviation), book.name)
    }

    // Derive names that are exact matches and prefixes of another book.
    const ambiguousNames = new Set(testBible.books.filter((book) => testBible.books.some((other) => other !== book && other.name.startsWith(book.name))).map(({ name }) => name))

    for (const book of testBible.books) {
        // A bare exact name should resolve unless another book starts with it.
        helper.bookSearch("")
        const directResult = helper.bookSearch(book.name)
        assert.equal(directResult.book, ambiguousNames.has(book.name) ? 0 : book.number, book.name)

        // Type each name one character at a time and verify intermediate matches.
        helper.bookSearch("")
        let search = ""
        let result
        for (const character of book.name) {
            search += character
            result = helper.bookSearch(search)

            const matchedBook = testBible.books.find(({ number }) => number === result.book)
            if (matchedBook) {
                const searchName = search.trim()
                assert.ok(matchedBook.name.startsWith(searchName) || matchedBook.abbreviation === searchName, search)
            } else assert.equal(result.autocompleted, search, search)
        }

        result = helper.bookSearch(`${search} `)
        assert.equal(result.book, book.number, book.name)
        assert.equal(result.autocompleted, `${book.name} `, book.name)

        // Backspacing one character at a time should never re-autocomplete and trap the input.
        for (let i = result.autocompleted.length - 1; i >= 0; i--) {
            const backspaced = result.autocompleted.slice(0, i)
            assert.equal(helper.bookSearch(backspaced).autocompleted, backspaced, `${book.name} (backspace to "${backspaced}")`)
        }
    }
})

function createBook(number, name, abbreviation) {
    return {
        number,
        name,
        ...(abbreviation ? { abbreviation } : {}),
        chapters: Array.from({ length: 10 }, (_, index) => ({
            number: index + 1,
            verses: Array.from({ length: 10 }, (_, verseIndex) => ({
                number: verseIndex + 1,
                text: `${name} verse ${verseIndex + 1}`
            }))
        }))
    }
}
