import * as vscode from 'vscode';
import { NewsService, NewsArticle } from './api';

export interface Topic {
  id: string;
  name: string;
  selected: boolean;
}

export class DailyDevComprehensiveProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'dailyDev.blogList';

  private currentView: 'topics' | 'blogs' | 'article' = 'blogs';
  private selectedTopics: string[] = [];
  private articles: NewsArticle[] = [];
  private currentArticle: NewsArticle | null = null;

  constructor(private readonly context: vscode.ExtensionContext) {
    console.log('🏗️ DailyDevComprehensiveProvider constructor called');
    // Load initial sample articles
    this.articles = this.getSampleArticles();
    console.log('📋 Initial articles loaded:', this.articles.length);
    
    // Immediately try to fetch real articles
    this.fetchArticlesImmediately();
  }

  private async fetchArticlesImmediately() {
    try {
      console.log('🚀 Starting immediate article fetch...');
      
      // Fetch from multiple sources concurrently for maximum content
      const [techArticles, webDevArticles, aiArticles] = await Promise.all([
        NewsService.fetchTechNews(),
        NewsService.fetchWebDevNews(),
        NewsService.fetchAIAndMLNews()
      ]);

      // Combine all articles
      const allArticles = [...techArticles, ...webDevArticles, ...aiArticles];
      
      // Remove duplicates based on URL
      const uniqueArticles = allArticles.filter((article, index, self) =>
        index === self.findIndex((t) => t.url === article.url)
      );

      console.log(`🎉 Successfully fetched ${uniqueArticles.length} unique articles from multiple sources!`);
      
      this.articles = uniqueArticles;
    } catch (error) {
      console.error('❌ Error fetching articles immediately:', error);
      this.articles = this.getSampleArticles();
    }
  }

  resolveWebviewView(
    webviewView: vscode.WebviewView,
    context: vscode.WebviewViewResolveContext,
    token: vscode.CancellationToken
  ): void | Thenable<void> {
    console.log('🎯 resolveWebviewView called - webview view is being resolved');
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this.context.extensionUri]
    };

    this.loadUserPreferences();
    
    // Ensure we always start with blogs view
    this.currentView = 'blogs';
    console.log('🔄 Setting current view to blogs and rendering view');
    this.renderView(webviewView);
    
    // Fetch articles after rendering the view using IIFE to handle async
    (async () => {
      console.log('🔄 Automatically fetching articles on view load');
      await this.fetchArticles(webviewView);
    })();

    // Handle messages from the webview
    webviewView.webview.onDidReceiveMessage(
      async (message) => {
        switch (message.command) {
          case 'webviewReady':
            console.log('✅ Webview is ready, fetching articles');
            await this.fetchArticles(webviewView);
            break;
          case 'selectTopics':
            this.selectedTopics = message.topics;
            this.saveUserPreferences();
            this.currentView = 'blogs';
            this.renderView(webviewView);
            await this.fetchArticles(webviewView);
            break;
          case 'viewArticle':
            this.currentArticle = message.article;
            this.currentView = 'article';
            // Show loading state first
            webviewView.webview.html = this.getLoadingHtml();
            // Fetch full article content
            const fullContent = await NewsService.fetchFullArticle(message.article.url);
            if (this.currentArticle) {
              this.currentArticle.fullContent = fullContent;
            }
            this.renderView(webviewView);
            break;
          case 'backToTopics':
            this.currentView = 'topics';
            this.renderView(webviewView);
            break;
          case 'backToBlogs':
            this.currentView = 'blogs';
            this.renderView(webviewView);
            break;
          case 'bookmark':
            this.bookmarkArticle(message.article);
            break;
          case 'openInBrowser':
            vscode.env.openExternal(vscode.Uri.parse(message.url));
            break;
          case 'refresh':
            console.log('🔄 Refresh command received');
            await this.fetchArticles(webviewView);
            break;
        }
      },
      undefined,
      this.context.subscriptions
    );
  }

  private async fetchArticles(webviewView: vscode.WebviewView) {
    try {
      console.log('🚀 Starting comprehensive article fetch...');
      
      // Fetch from multiple sources concurrently for maximum content
      const [techArticles, webDevArticles, aiArticles] = await Promise.all([
        NewsService.fetchTechNews(),
        NewsService.fetchWebDevNews(),
        NewsService.fetchAIAndMLNews()
      ]);

      // Combine all articles
      const allArticles = [...techArticles, ...webDevArticles, ...aiArticles];
      
      // Remove duplicates based on URL
      const uniqueArticles = allArticles.filter((article, index, self) =>
        index === self.findIndex((t) => t.url === article.url)
      );

      console.log(`🎉 Successfully fetched ${uniqueArticles.length} unique articles from multiple sources!`);
      
      this.articles = uniqueArticles;
      
      webviewView.webview.postMessage({
        command: 'renderBlogs',
        articles: this.articles
      });
    } catch (error) {
      console.error('❌ Error fetching articles:', error);
      webviewView.webview.postMessage({
        command: 'renderBlogs',
        articles: this.getSampleArticles()
      });
    }
  }

  private renderView(webviewView: vscode.WebviewView) {
    console.log('🎨 renderView called for view type:', this.currentView);
    switch (this.currentView) {
      case 'topics':
        console.log('🎨 Rendering topic selector view');
        webviewView.webview.html = this.getTopicSelectorHtml();
        break;
      case 'blogs':
        console.log('🎨 Rendering blog list view');
        webviewView.webview.html = this.getBlogListHtml();
        break;
      case 'article':
        console.log('🎨 Rendering article view');
        webviewView.webview.html = this.getArticleViewHtml();
        break;
    }
  }

  private getTopicSelectorHtml(): string {
    const topics = [
      { id: 'ai', name: 'Artificial Intelligence', icon: '🤖' },
      { id: 'web', name: 'Web Development', icon: '🌐' },
      { id: 'mobile', name: 'Mobile Development', icon: '📱' },
      { id: 'cloud', name: 'Cloud Computing', icon: '☁️' },
      { id: 'security', name: 'Cyber Security', icon: '🔒' },
      { id: 'devops', name: 'DevOps', icon: '⚙️' },
      { id: 'blockchain', name: 'Blockchain', icon: '🔗' },
      { id: 'data', name: 'Data Science', icon: '📊' }
    ];

    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta http-equiv="Content-Security-Policy"
              content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; script-src 'unsafe-inline';">
        <title>Daily.dev - Topic Selection</title>
        <style>
          body {
            padding: 15px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            margin: 0;
            color: var(--vscode-foreground);
            background: var(--vscode-editor-background);
            height: 100vh;
            box-sizing: border-box;
          }
          
          .header {
            margin-bottom: 20px;
            text-align: center;
          }
          
          h2 {
            margin: 0 0 10px 0;
            font-size: 18px;
            font-weight: 600;
            color: var(--vscode-text-foreground);
          }
          
          p {
            margin: 0 0 20px 0;
            color: var(--vscode-descriptionForeground);
            font-size: 13px;
            line-height: 1.4;
          }
          
          .topics-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
            margin-bottom: 20px;
          }
          
          .topic-card {
            background: var(--vscode-editor-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 8px;
            padding: 15px;
            cursor: pointer;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            gap: 10px;
          }
          
          .topic-card:hover {
            border-color: var(--vscode-activityBar-inactiveForeground);
            background: var(--vscode-editor-inactiveSelectionBackground);
          }
          
          .topic-card.selected {
            border-color: var(--vscode-button-background);
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
          }
          
          .topic-icon {
            font-size: 20px;
          }
          
          .topic-name {
            font-size: 14px;
            font-weight: 500;
          }
          
          .actions {
            display: flex;
            gap: 10px;
            justify-content: center;
          }
          
          button {
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            padding: 10px 20px;
            border-radius: 6px;
            font-size: 14px;
            cursor: pointer;
            transition: background 0.2s;
          }
          
          button:hover {
            background: var(--vscode-button-hoverBackground);
          }
          
          button.secondary {
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
          }
          
          button.secondary:hover {
            background: var(--vscode-button-secondaryHoverBackground);
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>📰 Welcome to Daily.dev</h2>
          <p>Select your favorite tech topics to get personalized news</p>
        </div>
        
        <div class="topics-grid">
          ${this.getTopicCardsHtml()}
        </div>
        
        <div class="actions">
          <button onclick="selectTopics()">Start Reading</button>
          <button class="secondary" onclick="selectAllTopics()">Select All</button>
        </div>
        
        <script>
          const vscode = acquireVsCodeApi();
          let selectedTopics = ${JSON.stringify(this.selectedTopics)};
          
          function toggleTopic(topicId) {
            const index = selectedTopics.indexOf(topicId);
            if (index > -1) {
              selectedTopics.splice(index, 1);
            } else {
              selectedTopics.push(topicId);
            }
            updateTopicCards();
          }
          
          function updateTopicCards() {
            const cards = document.querySelectorAll('.topic-card');
            cards.forEach(card => {
              const topicId = card.dataset.topic;
              if (selectedTopics.includes(topicId)) {
                card.classList.add('selected');
              } else {
                card.classList.remove('selected');
              }
            });
          }
          
          function selectTopics() {
            if (selectedTopics.length === 0) {
              vscode.postMessage({ command: 'selectTopics', topics: ['ai', 'web', 'mobile'] });
            } else {
              vscode.postMessage({ command: 'selectTopics', topics: selectedTopics });
            }
          }
          
          function selectAllTopics() {
            selectedTopics = ['ai', 'web', 'mobile', 'cloud', 'security', 'devops', 'blockchain', 'data'];
            updateTopicCards();
          }
          
          // Initialize
          updateTopicCards();
          
          // Notify extension that webview is ready
          window.addEventListener('load', () => {
            vscode.postMessage({ command: 'webviewReady' });
          });
        </script>
      </body>
      </html>
    `;
  }

  private getBlogListHtml(): string {
    // Start with sample articles to show immediately
    const articlesToShow = this.articles.length > 0 ? this.articles : this.getSampleArticles();
    const articlesDataJson = JSON.stringify(articlesToShow);
    const articlesHtml = articlesToShow.map((article, index) => {
      const contentPreview = article.content.length > 150
        ? article.content.substring(0, 150) + '...'
        : article.content;

      return '<div class="card" data-id="' + article.id + '" onclick="viewArticle(' + index + ')">' +
        (article.imageUrl ? '<img src="' + article.imageUrl + '" class="thumb" />' : '') +
        '<h4>' + article.title + '</h4>' +
        '<p>' + contentPreview + '</p>' +
        '<div class="card-meta">' +
        '<span>📅 ' + new Date(article.date).toLocaleDateString() + '</span>' +
        '<span>⭐ Bookmark</span>' +
        '</div>' +
        '</div>';
    }).join('');

    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta http-equiv="Content-Security-Policy"
              content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; script-src 'unsafe-inline';">
        <title>Daily.dev - Today's Blogs</title>
        <style>
          body {
            padding: 15px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            margin: 0;
            color: var(--vscode-foreground);
            background: var(--vscode-editor-background);
            height: 100vh;
            box-sizing: border-box;
            display: flex;
            flex-direction: column;
          }
          
          .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 1px solid var(--vscode-panel-border);
          }
          
          h3 {
            margin: 0;
            font-size: 16px;
            font-weight: 600;
            color: var(--vscode-text-foreground);
          }
          
          .controls {
            display: flex;
            gap: 8px;
          }
          
          button {
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            padding: 6px 12px;
            border-radius: 4px;
            font-size: 12px;
            cursor: pointer;
            transition: background 0.2s;
          }
          
          button:hover {
            background: var(--vscode-button-hoverBackground);
          }
          
          .articles {
            flex: 1;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            gap: 12px;
          }
          
          .card {
            background: var(--vscode-editor-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 8px;
            padding: 15px;
            cursor: pointer;
            transition: all 0.2s;
          }
          
          .card img.thumb {
            width: 100%;
            height: 120px;
            object-fit: cover;
            border-radius: 6px;
            margin-bottom: 8px;
          }
          
          .card:hover {
            border-color: var(--vscode-activityBar-inactiveForeground);
            background: var(--vscode-editor-inactiveSelectionBackground);
          }
          
          .card h4 {
            margin: 0 0 8px 0;
            font-size: 14px;
            font-weight: 600;
            line-height: 1.3;
            color: var(--vscode-text-foreground);
          }
          
          .card p {
            margin: 0 0 12px 0;
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
            line-height: 1.4;
          }
          
          .card-meta {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 11px;
            color: var(--vscode-descriptionForeground);
          }
          
          .loading {
            text-align: center;
            padding: 20px;
            color: var(--vscode-descriptionForeground);
            font-size: 13px;
          }
          
          .error {
            color: var(--vscode-errorForeground);
            font-size: 13px;
            text-align: center;
            padding: 10px;
            background: var(--vscode-editor-inactiveSelectionBackground);
            border-radius: 4px;
          }
          
          /* Modal Styles */
          .modal {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.7);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
          }
          
          .modal-content {
            background: var(--vscode-editor-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 8px;
            width: 90%;
            max-width: 600px;
            max-height: 80vh;
            overflow-y: auto;
            padding: 20px;
            position: relative;
          }
          
          .modal-header {
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 1px solid var(--vscode-panel-border);
          }
          
          .modal-header h2 {
            margin: 0 0 8px 0;
            font-size: 18px;
            font-weight: 600;
            color: var(--vscode-text-foreground);
            line-height: 1.3;
          }
          
          .modal-date {
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
          }
          
          .modal-image {
            width: 100%;
            height: 200px;
            object-fit: cover;
            border-radius: 6px;
            margin: 15px 0;
          }
          
          .modal-body {
            font-size: 14px;
            line-height: 1.6;
            color: var(--vscode-text-foreground);
            margin-bottom: 20px;
          }
          
          .modal-actions {
            display: flex;
            gap: 10px;
            flex-wrap: wrap;
          }
          
          .modal-actions button {
            flex: 1;
            min-width: 120px;
          }
          
          .close {
            position: absolute;
            top: 15px;
            right: 15px;
            font-size: 24px;
            font-weight: bold;
            color: var(--vscode-descriptionForeground);
            cursor: pointer;
            background: none;
            border: none;
            padding: 0;
            width: 30px;
            height: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 50%;
          }
          
          .close:hover {
            background: var(--vscode-editor-inactiveSelectionBackground);
            color: var(--vscode-text-foreground);
          }
        </style>
      </head>
      <body>
        <div id="articles" class="articles">
          ${articlesHtml}
        </div>
        
        <script>
          const vscode = acquireVsCodeApi();

          // State management for list vs reader view
          let currentView = 'list'; // 'list' or 'reader'
          let articlesData = ${articlesDataJson}; // Store articles data

          function backToTopics() {
            vscode.postMessage({ command: 'backToTopics' });
          }

          function refreshBlogs() {
            vscode.postMessage({ command: 'refresh' });
          }

          function viewArticle(index) {
            // Send message to extension to show article in reader view
            const article = articlesData[index];
            if (article) {
              vscode.postMessage({ command: 'viewArticle', article: article });
            }
          }

          function openInBrowser(url) {
            vscode.postMessage({ command: 'openInBrowser', url: url });
          }
          
          function bookmarkArticle(article) {
            vscode.postMessage({ command: 'bookmark', article: article });
          }
          
          function shareArticle(article) {
            const text = article.title + ' - ' + article.content.substring(0, 100) + '...';
            navigator.clipboard.writeText(text).then(() => {
              vscode.postMessage({ command: 'showMessage', message: 'Article link copied to clipboard!' });
            });
          }
          
          function backToList() {
            // Switch back to list view
            document.getElementById('readerView').style.display = 'none';
            document.getElementById('listView').style.display = 'block';
            currentView = 'list';
          }

          // Notify extension that webview is ready
          window.addEventListener('load', () => {
            vscode.postMessage({ command: 'webviewReady' });
          });
          
          window.addEventListener('message', event => {
            const message = event.data;
            switch (message.command) {
              case 'renderBlogs':
                renderBlogs(message.articles);
                break;
              case 'showArticle':
                showArticle(message.article);
                break;
            }
          });
          
          function renderBlogs(articles) {
            const container = document.getElementById('articles');
            if (!articles || articles.length === 0) {
              container.innerHTML = '<div class="error">No articles available. Try changing topics or refreshing.</div>';
              return;
            }

            // Store articles for click handlers
            articlesData = articles;

            container.innerHTML = articles.map((article, index) => {
              const contentPreview = article.content.length > 150
                ? article.content.substring(0, 150) + '...'
                : article.content;

              return '<div class="card" data-id="' + article.id + '" onclick="viewArticle(' + index + ')">' +
                (article.imageUrl ? '<img src="' + article.imageUrl + '" class="thumb" />' : '') +
                '<h4>' + article.title + '</h4>' +
                '<p>' + contentPreview + '</p>' +
                '<div class="card-meta">' +
                '<span>📰 Tech News</span>' +
                '<span>⭐ Bookmark</span>' +
                '</div>' +
                '</div>';
            }).join('');
          }
        </script>
      </body>
      </html>
    `;
  }

  private getArticleViewHtml(): string {
    if (!this.currentArticle) {
      return '<div style="padding: 20px; text-align: center; color: var(--vscode-descriptionForeground);">No article selected</div>';
    }

    const article = this.currentArticle;
    
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta http-equiv="Content-Security-Policy"
              content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; script-src 'unsafe-inline';">
        <title>Daily.dev - Article</title>
        <style>
          * {
            box-sizing: border-box;
          }

          body {
            padding: 20px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            margin: 0;
            color: var(--vscode-foreground);
            background: var(--vscode-editor-background);
            min-height: 100vh;
          }

          .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 20px;
            padding-bottom: 15px;
            border-bottom: 1px solid var(--vscode-panel-border);
          }

          h3 {
            margin: 0;
            font-size: 16px;
            font-weight: 600;
            color: var(--vscode-text-foreground);
          }

          .controls {
            display: flex;
            gap: 8px;
          }

          button {
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            padding: 8px 16px;
            border-radius: 4px;
            font-size: 13px;
            cursor: pointer;
            transition: background 0.2s;
          }

          button:hover {
            background: var(--vscode-button-hoverBackground);
          }

          button.primary {
            background: var(--vscode-button-background);
            font-weight: 500;
          }

          button.secondary {
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
          }

          .article-content {
            max-width: 100%;
          }

          .article-image {
            width: 100%;
            max-height: 250px;
            object-fit: cover;
            border-radius: 8px;
            margin-bottom: 20px;
          }

          .article-title {
            font-size: 22px;
            font-weight: 700;
            margin-bottom: 15px;
            color: var(--vscode-text-foreground);
            line-height: 1.4;
          }

          .article-meta {
            font-size: 13px;
            color: var(--vscode-descriptionForeground);
            margin-bottom: 25px;
            display: flex;
            gap: 20px;
            flex-wrap: wrap;
          }

          .article-meta span {
            display: flex;
            align-items: center;
            gap: 5px;
          }

          .article-body {
            font-size: 15px;
            line-height: 1.8;
            color: var(--vscode-text-foreground);
            white-space: pre-wrap;
            word-wrap: break-word;
            margin-bottom: 30px;
          }

          .article-actions {
            margin-top: 25px;
            padding-top: 20px;
            border-top: 1px solid var(--vscode-panel-border);
            display: flex;
            gap: 12px;
            flex-wrap: wrap;
          }

          .back-btn {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            margin-bottom: 20px;
            padding: 8px 12px;
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
            border: none;
            border-radius: 6px;
            cursor: pointer;
            font-size: 13px;
            transition: background 0.2s;
          }

          .back-btn:hover {
            background: var(--vscode-button-secondaryHoverBackground);
          }
        </style>
      </head>
      <body>
        <button class="back-btn" onclick="backToBlogs()">← Back to Articles</button>

        <div class="article-content">
          ${article.imageUrl ? `<img src="${article.imageUrl}" class="article-image" alt="${article.title}">` : ''}

          <h1 class="article-title">${article.title}</h1>

          <div class="article-meta">
            <span>📰 Tech News</span>
            <span>📅 ${new Date(article.date).toLocaleDateString()}</span>
          </div>

          <div class="article-body">${article.fullContent || article.content}</div>

          <div class="article-actions">
            <button class="primary" onclick="openInBrowser('${article.url}')">🔗 Read Full Article</button>
            <button class="secondary" onclick="bookmarkArticle()">⭐ Bookmark</button>
            <button class="secondary" onclick="shareArticle()">📤 Share</button>
          </div>
        </div>
        
        <script>
          const vscode = acquireVsCodeApi();
          
          function backToBlogs() {
            vscode.postMessage({ command: 'backToBlogs' });
          }
          
          function bookmarkArticle() {
            vscode.postMessage({ command: 'bookmark', article: ${JSON.stringify(article)} });
          }
          
          function openInBrowser(url) {
            vscode.postMessage({ command: 'openInBrowser', url: url });
          }
          
          function shareArticle() {
            // Simple share functionality
            const text = "${article.title} - ${article.content.substring(0, 100)}...";
            navigator.clipboard.writeText(text).then(() => {
              vscode.postMessage({ command: 'showMessage', message: 'Article link copied to clipboard!' });
            });
          }
          
          // Notify extension that webview is ready
          window.addEventListener('load', () => {
            vscode.postMessage({ command: 'webviewReady' });
          });
        </script>
      </body>
      </html>
    `;
  }

  private getLoadingHtml(): string {
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta http-equiv="Content-Security-Policy"
              content="default-src 'none'; style-src 'unsafe-inline';">
        <title>Loading...</title>
        <style>
          body {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background: var(--vscode-editor-background);
            color: var(--vscode-foreground);
          }
          .spinner {
            width: 40px;
            height: 40px;
            border: 3px solid var(--vscode-panel-border);
            border-top-color: var(--vscode-button-background);
            border-radius: 50%;
            animation: spin 1s linear infinite;
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
          .loading-text {
            margin-top: 16px;
            font-size: 14px;
            color: var(--vscode-descriptionForeground);
          }
        </style>
      </head>
      <body>
        <div class="spinner"></div>
        <div class="loading-text">Loading article...</div>
      </body>
      </html>
    `;
  }

  private getTopicCardsHtml(): string {
    const topics = [
      { id: 'ai', name: 'Artificial Intelligence', icon: '🤖' },
      { id: 'web', name: 'Web Development', icon: '🌐' },
      { id: 'mobile', name: 'Mobile Development', icon: '📱' },
      { id: 'cloud', name: 'Cloud Computing', icon: '☁️' },
      { id: 'security', name: 'Cyber Security', icon: '🔒' },
      { id: 'devops', name: 'DevOps', icon: '⚙️' },
      { id: 'blockchain', name: 'Blockchain', icon: '🔗' },
      { id: 'data', name: 'Data Science', icon: '📊' }
    ];

    return topics.map(topic => `
      <div class="topic-card" data-topic="${topic.id}" onclick="toggleTopic('${topic.id}')">
        <span class="topic-icon">${topic.icon}</span>
        <span class="topic-name">${topic.name}</span>
      </div>
    `).join('');
  }

  private bookmarkArticle(article: NewsArticle) {
    const bookmarks = this.getBookmarks();
    if (!bookmarks.find((b: NewsArticle) => b.url === article.url)) {
      bookmarks.push(article);
      this.saveBookmarks(bookmarks);
      vscode.window.showInformationMessage('Article bookmarked!');
    } else {
      vscode.window.showInformationMessage('Article already bookmarked.');
    }
  }

  private getBookmarks(): NewsArticle[] {
    return this.context.globalState.get<NewsArticle[]>('dailyDev.bookmarks', []);
  }

  private saveBookmarks(bookmarks: NewsArticle[]) {
    this.context.globalState.update('dailyDev.bookmarks', bookmarks);
  }

  private loadUserPreferences() {
    this.selectedTopics = this.context.globalState.get<string[]>('dailyDev.selectedTopics', []);
  }

  private saveUserPreferences() {
    this.context.globalState.update('dailyDev.selectedTopics', this.selectedTopics);
  }

  private getSampleArticles(): NewsArticle[] {
    return [
      {
        id: '1',
        title: 'The Future of AI in Software Development',
        content: 'Artificial intelligence is revolutionizing the way we write code. From intelligent code completion to automated testing, AI tools are becoming essential for modern developers. This article explores the latest trends and how AI is shaping the future of software development.',
        date: new Date().toISOString(),
        imageUrl: 'https://placekitten.com/200/200',
        url: 'https://daily.dev/ai-future'
      },
      {
        id: '2',
        title: 'Web Development Best Practices in 2026',
        content: 'As web technologies continue to evolve, developers need to stay updated with the latest best practices. This comprehensive guide covers modern web development techniques, performance optimization, and security considerations for building robust web applications.',
        date: new Date().toISOString(),
        imageUrl: 'https://placekitten.com/200/201',
        url: 'https://daily.dev/web-best-practices'
      },
      {
        id: '3',
        title: 'Mobile App Development Trends to Watch',
        content: 'The mobile app development landscape is constantly changing. From cross-platform frameworks to AI-powered features, this article highlights the key trends that will shape mobile app development in the coming year.',
        date: new Date().toISOString(),
        imageUrl: 'https://placekitten.com/200/202',
        url: 'https://daily.dev/mobile-trends'
      }
    ];
  }
}