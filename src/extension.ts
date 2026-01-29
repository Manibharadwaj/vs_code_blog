import * as vscode from 'vscode';
import { DailyDevComprehensiveProvider } from './DailyDevComprehensiveProvider';

export function activate(context: vscode.ExtensionContext) {
  console.log("🔥🔥🔥 DAILYDEV ACTIVATE CALLED 🔥🔥🔥");

  // Register comprehensive sidebar provider IMMEDIATELY
  const comprehensiveProvider = new DailyDevComprehensiveProvider(context);
  
  const webviewRegistration = vscode.window.registerWebviewViewProvider(
    DailyDevComprehensiveProvider.viewType,
    comprehensiveProvider,
    {
      webviewOptions: {
        retainContextWhenHidden: true
      }
    }
  );
  
  console.log("✅ Provider registered for dailyDev.blogList");
  
  context.subscriptions.push(webviewRegistration);
  console.log('✅ Webview provider registered synchronously');

  // Register command to open article in browser
  const openInBrowserCommand = vscode.commands.registerCommand('dailyDev.openInBrowser', (url: string) => {
    vscode.env.openExternal(vscode.Uri.parse(url));
  });

  // Add disposables to context
  context.subscriptions.push(openInBrowserCommand);
}

export function deactivate() {
  // Cleanup if needed
}