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
import { buildJsonRpcRequest, parseRpcResult } from './rpc.ts';

test('buildJsonRpcRequest: endpoint, basic auth, and json-rpc body', () => {
	const req = buildJsonRpcRequest(
		{ baseUrl: 'https://organon.beco.cc', username: 'drbeco', apiToken: 'tok' },
		'createTask',
		{ title: 'T', project_id: 7, description: 'D' },
	);
	assert.equal(req.url, 'https://organon.beco.cc/jsonrpc.php');
	assert.equal(req.headers['Content-Type'], 'application/json');
	assert.equal(req.headers.Authorization, 'Basic ' + btoa('drbeco:tok'));
	const body = JSON.parse(req.body);
	assert.equal(body.jsonrpc, '2.0');
	assert.equal(body.method, 'createTask');
	assert.deepEqual(body.params, { title: 'T', project_id: 7, description: 'D' });
});

test('buildJsonRpcRequest: strips trailing slashes from the base URL', () => {
	const req = buildJsonRpcRequest(
		{ baseUrl: 'https://x.example///', username: 'u', apiToken: 't' },
		'getMe',
		{},
	);
	assert.equal(req.url, 'https://x.example/jsonrpc.php');
});

test('parseRpcResult: returns result, or throws error.message', () => {
	assert.equal(parseRpcResult({ result: 42 }), 42);
	assert.equal(parseRpcResult({ result: false }), false);
	assert.throws(() => parseRpcResult({ error: { message: 'boom' } }), /boom/);
});
