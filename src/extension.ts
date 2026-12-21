import { workspace, ExtensionContext, commands, window } from "vscode"

import {
	LanguageClient,
	LanguageClientOptions,
	ServerOptions,
	TransportKind,
} from "vscode-languageclient/node"
import { existsSync } from "node:fs"

class CVAClient {
	client: LanguageClient | null = null

	constructor() {
		this.setup(false)
	}

	setup(isRestart: boolean): void {
		const config = workspace.getConfiguration("cva-language")

		const binaryPath: string | undefined = config.get<string>("binaryPath")

		if (!binaryPath) {
			window.showErrorMessage(
				`An Error occurred, while trying to ${
					isRestart ? "restart" : "start"
				} the CVA LSP: no binary path specified`,
			)
			return
		}

		if (!existsSync(binaryPath)) {
			window.showErrorMessage(
				`An Error occurred, while trying to ${
					isRestart ? "restart" : "start"
				} the CVA LSP: Couldn't find compiler with specified path: '${binaryPath}'`,
			)
			return
		}

		//TODO: check the compiler version and capabilities, check if it's the CVA compiler !
		const serverOptions: ServerOptions = {
			run: {
				command: binaryPath,
				transport: TransportKind.stdio,
				args: ["--lsp"],
			},
			debug: {
				command: binaryPath,
				transport: TransportKind.stdio,
				args: ["--lsp"],
			},
		}

		const clientOptions: LanguageClientOptions = {
			documentSelector: ["cva", { scheme: "file", language: "cva" }],
		}

		// Create the language client and start the client.
		this.client = new LanguageClient(
			"cva_language_server",
			"Language Server For CVA",
			serverOptions,
			clientOptions,
		)
	}

	async start(): Promise<void> {
		if (this.client === null) {
			return
		}
		// Start the client. This will also launch the server
		await this.client.start()
	}

	async stop(): Promise<void> {
		if (this.client === null) {
			return undefined
		}

		await this.client.stop()
		this.client = null
	}

	async restart(): Promise<void> {
		await this.stop()
		this.setup(true)
		await this.start()
	}

	async dispose(): Promise<void> {
		await this.stop()
	}
}

let client: CVAClient | null = null

export async function activate(context: ExtensionContext): Promise<void> {
	client = new CVAClient()
	await client.start()

	context.subscriptions.push(
		commands.registerCommand(
			"cva-language.restartLanguageServer",
			async (): Promise<void> => {
				if (client === null) {
					client = new CVAClient()
					if (client !== null) {
						context.subscriptions.push(client)
						await client.start()
					}
				} else {
					await client.restart()
				}
			},
		),
	)
}

export async function deactivate(): Promise<void> {
	await client?.stop()
}
