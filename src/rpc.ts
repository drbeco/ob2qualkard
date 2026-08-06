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

// Pure Kanboard JSON-RPC helpers. No Obsidian imports, so both the request
// builder and the response parser are unit-testable without the network.

export interface RpcAuth {
	baseUrl: string;
	username: string;
	apiToken: string;
}

export interface JsonRpcRequest {
	url: string;
	headers: Record<string, string>;
	body: string;
}

// Build the authenticated JSON-RPC request for a Kanboard method. Kanboard
// authenticates with HTTP Basic "user:token"; the endpoint is /jsonrpc.php.
export function buildJsonRpcRequest(
	auth: RpcAuth,
	method: string,
	params: Record<string, unknown>,
): JsonRpcRequest {
	const base = auth.baseUrl.replace(/\/+$/, '');
	const token = toBase64(`${auth.username}:${auth.apiToken}`);
	return {
		url: `${base}/jsonrpc.php`,
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Basic ${token}`,
		},
		body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
	};
}

// btoa exists both in Obsidian (browser runtime) and in Node's test runner.
function toBase64(s: string): string {
	return btoa(s);
}

// Return the JSON-RPC `result`, or throw the `error.message` as an Error.
export function parseRpcResult(data: unknown): unknown {
	const d = data as { result?: unknown; error?: { message?: string } } | null;
	if (d && d.error) {
		throw new Error(d.error.message ?? 'Kanboard RPC error');
	}
	return d ? d.result : undefined;
}
