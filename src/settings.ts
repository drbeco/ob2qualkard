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

import { App, PluginSettingTab, Setting, SettingDefinitionItem } from 'obsidian';
import Ob2qualkardPlugin from './main';

export interface Ob2qualkardSettings {
	baseUrl: string;
	username: string;
	apiToken: string;
	board: string;
}

export const DEFAULT_SETTINGS: Ob2qualkardSettings = {
	baseUrl: 'https://organon.beco.cc',
	username: 'drbeco',
	apiToken: '',
	board: '',
};

interface FieldSpec {
	key: keyof Ob2qualkardSettings;
	name: string;
	desc: string;
	placeholder: string;
	password?: boolean;
}

// A single source of truth for the four text fields, shared by the modern
// declarative API and the imperative fallback below.
const FIELDS: FieldSpec[] = [
	{
		key: 'baseUrl',
		name: 'Kanboard URL',
		desc: 'Base URL of your Kanboard instance (without the /jsonrpc.php path).',
		placeholder: 'https://organon.beco.cc',
	},
	{
		key: 'username',
		name: 'API username',
		desc: 'Kanboard user whose personal API token is used.',
		placeholder: 'drbeco',
	},
	{
		key: 'apiToken',
		name: 'API token',
		desc: 'Personal API token for that user. Stored in plain text in this vault (data.json) - do not commit or publicly sync it.',
		placeholder: 'paste token',
		password: true,
	},
	{
		key: 'board',
		name: 'Study board',
		desc: 'Display name of the QualKard-enabled board that cards are pushed to.',
		placeholder: 'Direito',
	},
];

export class Ob2qualkardSettingTab extends PluginSettingTab {
	plugin: Ob2qualkardPlugin;

	constructor(app: App, plugin: Ob2qualkardPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	// Modern declarative settings (Obsidian 1.13+): rendered and indexed for
	// settings search. Ignored on older versions, which use display() below.
	getSettingDefinitions(): SettingDefinitionItem[] {
		return FIELDS.map(
			(f): SettingDefinitionItem => ({
				name: f.name,
				desc: f.desc,
				control: {
					type: 'text',
					key: f.key,
					defaultValue: DEFAULT_SETTINGS[f.key],
					placeholder: f.placeholder,
				},
			}),
		);
	}

	getControlValue(key: string): unknown {
		return this.plugin.settings[key as keyof Ob2qualkardSettings];
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		const text = typeof value === 'string' ? value : '';
		this.plugin.settings[key as keyof Ob2qualkardSettings] = text;
		await this.plugin.saveSettings();
	}

	// Imperative fallback for Obsidian < 1.13 (e.g. 1.12.x). Not called on
	// 1.13+ once getSettingDefinitions() returns a non-empty array.
	display(): void {
		this.containerEl.empty();
		for (const f of FIELDS) {
			new Setting(this.containerEl)
				.setName(f.name)
				.setDesc(f.desc)
				.addText((text) => {
					text
						.setPlaceholder(f.placeholder)
						.setValue(this.plugin.settings[f.key])
						.onChange(async (value) => {
							this.plugin.settings[f.key] = value;
							await this.plugin.saveSettings();
						});
					if (f.password) text.inputEl.type = 'password';
				});
		}
	}
}
