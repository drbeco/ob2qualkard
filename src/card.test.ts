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

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseQualcardBlocks, selectBlockToPush } from './card.ts';

test('parseQualcardBlocks: splits front/back on the first blank line', () => {
	const md = [
		'# Note title',
		'',
		'```qualcard',
		'When is judicial review available?',
		'',
		'Only on a concrete case or controversy',
		'brought by a party with standing.',
		'```',
		'',
		'more prose that is never sent',
	].join('\n');
	const blocks = parseQualcardBlocks(md);
	assert.equal(blocks.length, 1);
	assert.equal(blocks[0].front, 'When is judicial review available?');
	assert.equal(
		blocks[0].back,
		'Only on a concrete case or controversy\nbrought by a party with standing.',
	);
	assert.equal(blocks[0].hasAnswer, true);
});

test('parseQualcardBlocks: multi-line front collapses to a single-line title', () => {
	const md = ['```qualcard', 'A very', 'long prompt', '', 'the answer', '```'].join(
		'\n',
	);
	const blocks = parseQualcardBlocks(md);
	assert.equal(blocks.length, 1);
	assert.equal(blocks[0].front, 'A very long prompt');
	assert.equal(blocks[0].back, 'the answer');
});

test('parseQualcardBlocks: several blocks become several cards', () => {
	const md = [
		'```qualcard',
		'Front A',
		'',
		'Back A',
		'```',
		'',
		'```qualcard',
		'Front B',
		'',
		'Back B',
		'```',
	].join('\n');
	const blocks = parseQualcardBlocks(md);
	assert.equal(blocks.length, 2);
	assert.equal(blocks[0].front, 'Front A');
	assert.equal(blocks[1].front, 'Front B');
	assert.equal(blocks[0].startLine, 0);
	assert.equal(blocks[0].endLine, 4);
	assert.equal(blocks[1].startLine, 6);
	assert.equal(blocks[1].endLine, 10);
});

test('parseQualcardBlocks: a block with no blank line has no answer', () => {
	const md = ['```qualcard', 'Just a prompt, no answer', '```'].join('\n');
	const blocks = parseQualcardBlocks(md);
	assert.equal(blocks.length, 1);
	assert.equal(blocks[0].front, 'Just a prompt, no answer');
	assert.equal(blocks[0].back, '');
	assert.equal(blocks[0].hasAnswer, false);
});

test('parseQualcardBlocks: an unclosed fence is ignored', () => {
	const md = ['```qualcard', 'dangling front', '', 'dangling back'].join('\n');
	assert.equal(parseQualcardBlocks(md).length, 0);
});

test('selectBlockToPush: none / single / cursor / ambiguous', () => {
	const md = [
		'```qualcard',
		'Front A',
		'',
		'Back A',
		'```',
		'',
		'```qualcard',
		'Front B',
		'',
		'Back B',
		'```',
	].join('\n');
	const two = parseQualcardBlocks(md);

	assert.equal(selectBlockToPush([], 0).reason, 'none');

	const single = parseQualcardBlocks(['```qualcard', 'F', '', 'B', '```'].join('\n'));
	const s = selectBlockToPush(single, 99);
	assert.equal(s.reason, 'single');
	assert.equal(s.block?.front, 'F');

	const inB = selectBlockToPush(two, 7);
	assert.equal(inB.reason, 'cursor');
	assert.equal(inB.block?.front, 'Front B');

	const outside = selectBlockToPush(two, 5);
	assert.equal(outside.reason, 'ambiguous');
	assert.equal(outside.block, null);
});
