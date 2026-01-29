document.addEventListener('DOMContentLoaded', () => {
  const articlesContainer = document.getElementById('articles');
  const refreshBtn = document.getElementById('refreshBtn');
  const bookmarksBtn = document.getElementById('bookmarksBtn');

  function renderArticles(articlesToShow = articles) {
    articlesContainer.innerHTML = '';
    articlesToShow.forEach(article => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <img src="${article.image}" alt="${article.title}">
        <div class="card-content">
          <h3>${article.title}</h3>
          <p>${article.snippet}</p>
        </div>
        <div class="card-actions">
          <button onclick="openInBrowser('${article.url}')">Read Full</button>
          <button onclick="bookmarkArticle(${JSON.stringify(article)})">Bookmark</button>
        </div>
      `;
      articlesContainer.appendChild(card);
    });
  }

  window.openInBrowser = (url) => {
    vscode.postMessage({ command: 'openInBrowser', url });
  };

  window.bookmarkArticle = (article) => {
    vscode.postMessage({ command: 'bookmark', article });
  };

  refreshBtn.addEventListener('click', () => {
    vscode.postMessage({ command: 'refresh' });
  });

  bookmarksBtn.addEventListener('click', () => {
    vscode.postMessage({ command: 'showBookmarks' });
  });

  // Initial render
  renderArticles();
});