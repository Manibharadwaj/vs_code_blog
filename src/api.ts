import * as vscode from 'vscode';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load .env file from extension directory
dotenv.config({ path: path.join(__dirname, '..', '.env') });

export interface NewsArticle {
  id: string;
  title: string;
  content: string;
  date: string;
  imageUrl: string;
  url: string;
  fullContent?: string;
}

interface NewsApiResponse {
  results: Array<{
    article_id?: string;
    title?: string;
    description?: string;
    pubDate?: string;
    image_url?: string;
    link?: string;
  }>;
}

export class NewsService {
  private static readonly BASE_URL = 'https://newsdata.io/api/1/latest';

  private static getApiKey(): string {
    // First try VS Code settings (primary method)
    const config = vscode.workspace.getConfiguration('dailyDev');
    const apiKey = config.get<string>('apiKey');

    if (apiKey && apiKey.trim() !== '') {
      console.log('🔑 Using API key from VS Code settings');
      return apiKey.trim();
    }

    // Fallback to environment variable
    const envApiKey = process.env.DAILY_DEV_API_KEY;
    if (envApiKey && envApiKey.trim() !== '') {
      console.log('🔑 Using API key from environment variable');
      return envApiKey.trim();
    }

    // If no key found, use sample data
    console.log('⚠️ No API key found, using sample data');
    return ''; // Return empty string instead of throwing error
  }

  static async fetchFullArticle(url: string): Promise<string> {
    try {
      console.log('📄 Fetching full article from:', url);

      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const html = await response.text();

      // Extract main content from HTML
      return this.extractContent(html, url);
    } catch (error) {
      console.error('❌ Error fetching full article:', error);
      return '';
    }
  }

  private static extractContent(html: string, url: string): string {
    // Simple content extraction - look for common article patterns
    const patterns = [
      /<article[^>]*>([\s\S]*?)<\/article>/gi,
      /<div[^>]*class="[^"]*content[^"]*"[^>]*>([\s\S]*?)<\/div>/gi,
      /<div[^>]*class="[^"]*article[^"]*"[^>]*>([\s\S]*?)<\/div>/gi,
      /<div[^>]*class="[^"]*post[^"]*"[^>]*>([\s\S]*?)<\/div>/gi,
      /<main[^>]*>([\s\S]*?)<\/main>/gi
    ];

    let content = '';

    for (const pattern of patterns) {
      const matches = html.match(pattern);
      if (matches && matches.length > 0) {
        content = matches[0];
        break;
      }
    }

    if (!content) {
      // Fallback: get all paragraph content
      const paragraphs = html.match(/<p[^>]*>([\s\S]*?)<\/p>/gi);
      if (paragraphs) {
        content = paragraphs.slice(0, 20).join('\n');
      }
    }

    // Clean up HTML tags and decode entities
    content = content
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, '')
      .replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, '')
      .replace(/<header[^>]*>[\s\S]*?<\/header>/gi, '')
      .replace(/<aside[^>]*>[\s\S]*?<\/aside>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();

    // Limit content length
    if (content.length > 5000) {
      content = content.substring(0, 5000) + '...';
    }

    return content;
  }

  static async fetchTechNews(): Promise<NewsArticle[]> {
    const apiKey = this.getApiKey();
    
    // If no API key, return sample data immediately
    if (!apiKey) {
      console.log('📡 No API key, returning sample tech news');
      return this.getSampleNews();
    }
    
    try {
      console.log('📡 Fetching tech news from API...');
      
      const response = await fetch(
        `${this.BASE_URL}?apikey=${apiKey}&q=technology&country=in`
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json() as NewsApiResponse;
      
      console.log('📥 Received API response:', data.results?.length || 0, 'articles');
      
      if (data.results && Array.isArray(data.results)) {
        const articles = data.results
          .filter((item) => item.title && item.description)
          .map((item) => ({
            id: item.article_id || Math.random().toString(),
            title: item.title || 'No title',
            content: item.description || 'No description',
            date: item.pubDate || new Date().toISOString(),
            imageUrl: item.image_url || '',
            url: item.link || '#'
          }));

        console.log('✅ Successfully processed', articles.length, 'tech articles');
        return articles;
      }

      return [];
    } catch (error) {
      console.error('❌ Error fetching tech news:', error);
      return this.getSampleNews();
    }
  }

  static async fetchWebDevNews(): Promise<NewsArticle[]> {
    const apiKey = this.getApiKey();
    
    // If no API key, return sample data immediately
    if (!apiKey) {
      console.log('🌐 No API key, returning sample web dev news');
      return this.getSampleWebDevNews();
    }
    
    try {
      console.log('🌐 Fetching web development news from API...');
      
      const response = await fetch(
        `${this.BASE_URL}?apikey=${apiKey}&q=web%20development&country=in`
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json() as NewsApiResponse;
      
      console.log('📥 Received web dev API response:', data.results?.length || 0, 'articles');
      
      if (data.results && Array.isArray(data.results)) {
        const articles = data.results
          .filter((item) => item.title && item.description)
          .map((item) => ({
            id: item.article_id || Math.random().toString(),
            title: item.title || 'No title',
            content: item.description || 'No description',
            date: item.pubDate || new Date().toISOString(),
            imageUrl: item.image_url || '',
            url: item.link || '#'
          }));

        console.log('✅ Successfully processed', articles.length, 'web dev articles');
        return articles;
      }

      return [];
    } catch (error) {
      console.error('❌ Error fetching web dev news:', error);
      return this.getSampleWebDevNews();
    }
  }

  static async fetchAIAndMLNews(): Promise<NewsArticle[]> {
    const apiKey = this.getApiKey();
    
    // If no API key, return sample data immediately
    if (!apiKey) {
      console.log('🤖 No API key, returning sample AI/ML news');
      return this.getSampleAINews();
    }
    
    try {
      console.log('🤖 Fetching AI & ML news from API...');
      
      const response = await fetch(
        `${this.BASE_URL}?apikey=${apiKey}&q=artificial%20intelligence%20machine%20learning&country=in`
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json() as NewsApiResponse;
      
      console.log('📥 Received AI/ML API response:', data.results?.length || 0, 'articles');
      
      if (data.results && Array.isArray(data.results)) {
        const articles = data.results
          .filter((item) => item.title && item.description)
          .map((item) => ({
            id: item.article_id || Math.random().toString(),
            title: item.title || 'No title',
            content: item.description || 'No description',
            date: item.pubDate || new Date().toISOString(),
            imageUrl: item.image_url || '',
            url: item.link || '#'
          }));

        console.log('✅ Successfully processed', articles.length, 'AI/ML articles');
        return articles;
      }

      return [];
    } catch (error) {
      console.error('❌ Error fetching AI/ML news:', error);
      return this.getSampleAINews();
    }
  }

  static async fetchAllNews(): Promise<NewsArticle[]> {
    try {
      console.log('🚀 Starting comprehensive news fetch...');
      
      // Fetch from multiple sources concurrently
      const [techNews, webDevNews, aiNews] = await Promise.all([
        this.fetchTechNews(),
        this.fetchWebDevNews(),
        this.fetchAIAndMLNews()
      ]);

      // Combine all news sources
      const allArticles = [...techNews, ...webDevNews, ...aiNews];
      
      // Remove duplicates based on URL
      const uniqueArticles = allArticles.filter((article, index, self) =>
        index === self.findIndex((t) => t.url === article.url)
      );

      console.log('🎉 Successfully fetched', uniqueArticles.length, 'unique articles from all sources');
      
      // Sort by date (newest first)
      return uniqueArticles.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    } catch (error) {
      console.error('❌ Error fetching all news:', error);
      return this.getCombinedSampleNews();
    }
  }

  static async fetchPoliticsNews(): Promise<NewsArticle[]> {
    const apiKey = this.getApiKey();
    
    // If no API key, return sample data immediately
    if (!apiKey) {
      console.log('선거 No API key, returning sample politics news');
      return this.getSampleNews();
    }
    
    try {
      const response = await fetch(
        `${this.BASE_URL}?apikey=${apiKey}&q=politics&country=in`
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json() as NewsApiResponse;
      
      if (data.results && Array.isArray(data.results)) {
        return data.results
          .filter((item) => item.title && item.description)
          .map((item) => ({
            id: item.article_id || Math.random().toString(),
            title: item.title || 'No title',
            content: item.description || 'No description',
            date: item.pubDate || new Date().toISOString(),
            imageUrl: item.image_url || '',
            url: item.link || '#'
          }));
      }

      return [];
    } catch (error) {
      console.error('Error fetching politics news:', error);
      return this.getSampleNews();
    }
  }

  private static getSampleNews(): NewsArticle[] {
    return [
      {
        id: '1',
        title: 'Breaking: New VS Code Extension Released',
        content: 'A revolutionary new VS Code extension has been released that will change the way developers work forever.',
        date: new Date().toISOString(),
        imageUrl: 'https://placekitten.com/200/200',
        url: 'https://example.com/news1'
      },
      {
        id: '2',
        title: 'Tech Industry Trends 2026',
        content: 'The tech industry is evolving rapidly with new technologies emerging every day.',
        date: new Date().toISOString(),
        imageUrl: 'https://placekitten.com/200/201',
        url: 'https://example.com/news2'
      }
    ];
  }

  private static getSampleWebDevNews(): NewsArticle[] {
    return [
      {
        id: 'web1',
        title: 'Latest React Framework Updates',
        content: 'React continues to evolve with new features and performance improvements.',
        date: new Date().toISOString(),
        imageUrl: 'https://placekitten.com/200/202',
        url: 'https://example.com/web1'
      },
      {
        id: 'web2',
        title: 'CSS Grid vs Flexbox: Best Practices',
        content: 'Understanding when to use CSS Grid versus Flexbox for modern layouts.',
        date: new Date().toISOString(),
        imageUrl: 'https://placekitten.com/200/203',
        url: 'https://example.com/web2'
      }
    ];
  }

  private static getSampleAINews(): NewsArticle[] {
    return [
      {
        id: 'ai1',
        title: 'AI Revolution in Software Development',
        content: 'Artificial intelligence is transforming how we write and debug code.',
        date: new Date().toISOString(),
        imageUrl: 'https://placekitten.com/200/204',
        url: 'https://example.com/ai1'
      },
      {
        id: 'ai2',
        title: 'Machine Learning Breakthroughs 2026',
        content: 'New machine learning algorithms are achieving unprecedented accuracy.',
        date: new Date().toISOString(),
        imageUrl: 'https://placekitten.com/200/205',
        url: 'https://example.com/ai2'
      }
    ];
  }

  private static getCombinedSampleNews(): NewsArticle[] {
    return [
      {
        id: '1',
        title: 'Breaking: New VS Code Extension Released',
        content: 'A revolutionary new VS Code extension has been released that will change the way developers work forever.',
        date: new Date().toISOString(),
        imageUrl: 'https://placekitten.com/200/200',
        url: 'https://example.com/news1'
      },
      {
        id: '2',
        title: 'Tech Industry Trends 2026',
        content: 'The tech industry is evolving rapidly with new technologies emerging every day.',
        date: new Date().toISOString(),
        imageUrl: 'https://placekitten.com/200/201',
        url: 'https://example.com/news2'
      },
      {
        id: 'web1',
        title: 'Latest React Framework Updates',
        content: 'React continues to evolve with new features and performance improvements.',
        date: new Date().toISOString(),
        imageUrl: 'https://placekitten.com/200/202',
        url: 'https://example.com/web1'
      },
      {
        id: 'ai1',
        title: 'AI Revolution in Software Development',
        content: 'Artificial intelligence is transforming how we write and debug code.',
        date: new Date().toISOString(),
        imageUrl: 'https://placekitten.com/200/204',
        url: 'https://example.com/ai1'
      }
    ];
  }
}