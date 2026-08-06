// *************************************************************************
// * (C)opyright 2026         by Ruben Carlo Benante                       *
// *                                                                       *
// * This program is free software; you can redistribute it and/or modify  *
// *  it under the terms of the GNU General Public License as published by *
// *  the Free Software Foundation, either version 3 of the License, or    *
// *  (at your option) any later version.                                  *
// *                                                                       *
// * This program is distributed in the hope that it will be useful,       *
// *  but WITHOUT ANY WARRANTY; without even the implied warranty of       *
// *  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the        *
// *  GNU General Public License for more details.                         *
// *                                                                       *
// * You should have received a copy of the GNU General Public License     *
// *  along with this program.  If not, see http://www.gnu.org/licenses/.  *
// *                                                                       *
// * Contact author at:                                                    *
// *  Ruben Carlo Benante                                                  *
// *  rcb@beco.cc                                                          *
// *************************************************************************

// Pure block-parsing logic for ob2qualkard. No Obsidian imports, so it is
// unit-testable in isolation. A card lives only inside a ```qualcard fenced
// block; the first blank line splits the front (prompt -> Kanboard task title)
// from the back (answer -> task description).

export interface CardBlock {
	// The prompt: first paragraph of the block, collapsed to a single line.
	front: string;
	// The answer: everything after the first blank line, trimmed.
	back: string;
	// True when a blank-line divider exists and the text after it is non-empty.
	hasAnswer: boolean;
	// 0-based line indices of the opening and closing fence lines.
	startLine: number;
	endLine: number;
}

// Opening fence: up to 3 spaces, 3+ backticks, the info string "qualcard".
// Case-insensitive so ```Qualcard also works; documented as lowercase.
const OPEN_RE = /^ {0,3}(`{3,})qualcard\s*$/i;

// Extract every ```qualcard block from a note's Markdown text.
export function parseQualcardBlocks(markdown: string): CardBlock[] {
	const lines = markdown.split(/\r?\n/);
	const blocks: CardBlock[] = [];
	let i = 0;
	while (i < lines.length) {
		const line = lines[i];
		if (line === undefined) break;
		const open = line.match(OPEN_RE);
		if (!open) {
			i++;
			continue;
		}
		const fenceLen = open[1]?.length ?? 3;
		// Closing fence: backticks only, at least as many as the opener.
		const closeRe = new RegExp('^ {0,3}`{' + fenceLen + ',}\\s*$');
		const content: string[] = [];
		let j = i + 1;
		let closed = false;
		while (j < lines.length) {
			const cur = lines[j];
			if (cur === undefined) break;
			if (closeRe.test(cur)) {
				closed = true;
				break;
			}
			content.push(cur);
			j++;
		}
		if (closed) {
			blocks.push(buildBlock(content, i, j));
			i = j + 1;
		} else {
			// Unclosed fence: not a valid block; resume after the opener line.
			i++;
		}
	}
	return blocks;
}

function buildBlock(
	content: string[],
	startLine: number,
	endLine: number,
): CardBlock {
	// Skip leading blank lines, then find the first blank line: the divider.
	let start = 0;
	while (start < content.length && content[start]?.trim() === '') start++;
	let divider = -1;
	for (let k = start; k < content.length; k++) {
		if (content[k]?.trim() === '') {
			divider = k;
			break;
		}
	}
	const frontLines = content.slice(
		start,
		divider === -1 ? content.length : divider,
	);
	const front = collapse(frontLines.join(' '));
	const back = divider === -1 ? '' : content.slice(divider + 1).join('\n').trim();
	return { front, back, hasAnswer: back.length > 0, startLine, endLine };
}

// Join wrapped lines into a single-line title, squeezing runs of whitespace.
function collapse(text: string): string {
	return text.replace(/\s+/g, ' ').trim();
}

export type SelectReason = 'none' | 'single' | 'cursor' | 'ambiguous';

export interface Selection {
	block: CardBlock | null;
	reason: SelectReason;
}

// Pick which block the "push this note" command acts on:
//   0 blocks  -> none
//   1 block   -> that block (cursor position ignored)
//   >1 blocks -> the block containing the cursor, else ambiguous (push nothing).
export function selectBlockToPush(
	blocks: CardBlock[],
	cursorLine: number,
): Selection {
	if (blocks.length === 0) return { block: null, reason: 'none' };
	if (blocks.length === 1) {
		return { block: blocks[0] ?? null, reason: 'single' };
	}
	const hit = blocks.find(
		(b) => cursorLine >= b.startLine && cursorLine <= b.endLine,
	);
	return hit
		? { block: hit, reason: 'cursor' }
		: { block: null, reason: 'ambiguous' };
}
