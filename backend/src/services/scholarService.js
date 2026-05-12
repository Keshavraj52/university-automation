/**
 * Google Scholar Integration Service
 * Searches for research papers using Google Scholar API
 */

const axios = require('axios');

class ScholarService {
  constructor() {
    // Using SearchAPI.io for Google Scholar (requires API key)
    // Alternative: use serpapi or scholar.js
    this.apiKey = process.env.SEARCHAPI_KEY || process.env.SCHOLAR_API_KEY;
    this.baseURL = 'https://www.searchapi.io/api/v1/search';
  }

  /**
   * Search for research papers
   * @param {object} query - Search parameters
   * @returns {Promise<Array>} Array of research papers
   */
  async searchPapers(query) {
    try {
      const {
        queryText,
        yearRange = null,
        citationsMin = 0,
        author = null,
        limit = 10,
      } = query;

      // Build search query
      let searchQuery = queryText;
      if (yearRange) {
        searchQuery += ` after:${yearRange.start || 2020}`;
        if (yearRange.end) {
          searchQuery += ` before:${yearRange.end}`;
        }
      }
      if (author) {
        searchQuery += ` author:"${author}"`;
      }

      if (this.apiKey) {
        // Using SearchAPI.io
        const response = await axios.get(this.baseURL, {
          params: {
            api_key: this.apiKey,
            engine: 'google_scholar',
            q: searchQuery,
            num: limit,
          },
        });

        return this.parseSearchAPIResults(response.data, citationsMin);
      } else {
        // Mock response for development
        return this.mockSearchResults(queryText, citationsMin, limit);
      }
    } catch (error) {
      console.error('Scholar search error:', error.response?.data || error.message);
      
      // Return mock results on error for development
      return this.mockSearchResults(query.queryText, query.citationsMin || 0, query.limit || 10);
    }
  }

  /**
   * Parse SearchAPI.io results
   */
  parseSearchAPIResults(data, citationsMin) {
    const papers = [];
    
    if (data.organic_results) {
      for (const result of data.organic_results) {
        if (result.cited_by?.value >= citationsMin) {
          papers.push({
            title: result.title,
            authors: result.publication_info?.authors?.map(a => a.name) || [],
            abstract: result.snippet,
            publicationYear: result.publication_info?.year || null,
            venue: result.publication_info?.summary || '',
            citations: result.cited_by?.value || 0,
            url: result.link,
            pdfUrl: result.resources?.find(r => r.file_format === 'PDF')?.link || null,
            source: 'google_scholar',
            keywords: this.extractKeywords(result.title, result.snippet),
          });
        }
      }
    }

    return papers;
  }

  /**
   * Mock search results for development
   */
  mockSearchResults(queryText, citationsMin, limit) {
    const mockPapers = [];
    
    for (let i = 0; i < Math.min(limit, 5); i++) {
      const citations = Math.floor(Math.random() * 200) + citationsMin;
      mockPapers.push({
        title: `Research Paper ${i + 1} on ${queryText}`,
        authors: [`Author ${i + 1} A`, `Author ${i + 1} B`],
        abstract: `This paper discusses ${queryText} in detail. It presents novel approaches and significant findings that contribute to the field. The research methodology includes comprehensive analysis and experimental validation.`,
        publicationYear: 2022 + i,
        venue: `Conference on ${queryText} ${2022 + i}`,
        citations: citations,
        url: `https://example.com/paper${i + 1}`,
        pdfUrl: `https://example.com/paper${i + 1}.pdf`,
        source: 'google_scholar',
        keywords: queryText.split(' ').slice(0, 5),
      });
    }

    return mockPapers.filter(p => p.citations >= citationsMin);
  }

  /**
   * Extract keywords from text
   */
  extractKeywords(title, abstract) {
    // Simple keyword extraction (in production, use NLP)
    const text = `${title} ${abstract}`.toLowerCase();
    const commonWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
    const words = text.split(/\s+/).filter(w => w.length > 3 && !commonWords.includes(w));
    return [...new Set(words)].slice(0, 5);
  }

  /**
   * Get paper details by URL
   */
  async getPaperDetails(url) {
    try {
      // In production, fetch and parse paper details
      return {
        url,
        details: 'Paper details would be fetched and parsed here',
      };
    } catch (error) {
      console.error('Error fetching paper details:', error);
      throw error;
    }
  }
}

module.exports = new ScholarService();
