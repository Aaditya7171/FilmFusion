const express = require('express');
const axios = require('axios');
const { query } = require('../database/connection');
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const {
  trendingCache,
  popularCache,
  categoryCache,
  movieDetailsCache,
  searchCache,
  genresCache
} = require('../middleware/cache');

const router = express.Router();

const TMDB_BASE_URL = process.env.TMDB_BASE_URL;
const TMDB_API_KEY = process.env.TMDB_API_KEY;

const tmdbRequest = async (endpoint, params = {}) => {
  try {
    const response = await axios.get(`${TMDB_BASE_URL}${endpoint}`, {
      params: {
        api_key: TMDB_API_KEY,
        ...params
      }
    });
    return response.data;
  } catch (error) {
    console.error('TMDB API error:', error.response?.data || error.message);
    throw new Error('Failed to fetch data from TMDB');
  }
};

const determineCategory = (item, contentType) => {
  const originCountry = item.origin_country || [];
  const originalLanguage = item.original_language || '';

  if (originCountry.includes('KR') || originalLanguage === 'ko') {
    return 'k_drama';
  }

  if (originCountry.includes('JP') || originalLanguage === 'ja') {
    return 'anime';
  }

  if (originalLanguage === 'ta' || originalLanguage === 'te' ||
      originalLanguage === 'ml' || originalLanguage === 'kn') {
    return 'south';
  }

  if (originalLanguage === 'hi' || originCountry.includes('IN')) {
    return 'bollywood';
  }

  if (contentType === 'tv') {
    return 'web_series';
  }

  return 'hollywood';
};

const addCategoryTags = (items, contentType) => {
  return items.map(item => ({
    ...item,
    content_type: contentType,
    category: determineCategory(item, contentType)
  }));
};

const cacheContent = async (item, contentType) => {
  try {
    const category = determineCategory(item, contentType);

    const title = item.title || item.name || 'Unknown Title';

    await query(
      `INSERT INTO content_cache (content_id, content_type, category, title, name, overview,
       poster_path, backdrop_path, release_date, first_air_date, genre_ids, vote_average,
       vote_count, popularity, origin_country, original_language)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       ON CONFLICT (content_id, content_type) DO UPDATE SET
       category = EXCLUDED.category,
       title = EXCLUDED.title,
       name = EXCLUDED.name,
       overview = EXCLUDED.overview,
       poster_path = EXCLUDED.poster_path,
       backdrop_path = EXCLUDED.backdrop_path,
       release_date = EXCLUDED.release_date,
       first_air_date = EXCLUDED.first_air_date,
       genre_ids = EXCLUDED.genre_ids,
       vote_average = EXCLUDED.vote_average,
       vote_count = EXCLUDED.vote_count,
       popularity = EXCLUDED.popularity,
       origin_country = EXCLUDED.origin_country,
       original_language = EXCLUDED.original_language,
       cached_at = CURRENT_TIMESTAMP`,
      [
        item.id,
        contentType,
        category,
        title,
        item.name || null,
        item.overview || '',
        item.poster_path,
        item.backdrop_path,
        item.release_date || null,
        item.first_air_date || null,
        item.genre_ids || [],
        item.vote_average || 0,
        item.vote_count || 0,
        item.popularity || 0,
        item.origin_country || [],
        item.original_language || ''
      ]
    );
  } catch (error) {
    console.error('Error caching content:', error);
  }
};

router.get('/trending', optionalAuth, trendingCache, async (req, res) => {
  try {
    const { page = 1, category } = req.query;

    const [moviesData, tvData] = await Promise.all([
      tmdbRequest('/trending/movie/week', { page }),
      tmdbRequest('/trending/tv/week', { page })
    ]);

    const movies = addCategoryTags(moviesData.results, 'movie');
    const tvShows = addCategoryTags(tvData.results, 'tv');

    let allContent = [...movies, ...tvShows].sort((a, b) => b.popularity - a.popularity);

    if (category && category !== 'all') {
      allContent = allContent.filter(item => item.category === category);
    }

    res.json({
      page: parseInt(page),
      results: allContent.slice(0, 20),
      total_pages: Math.max(moviesData.total_pages, tvData.total_pages),
      total_results: moviesData.total_results + tvData.total_results
    });
  } catch (error) {
    console.error('Error fetching trending content:', error);
    res.status(500).json({ error: 'Failed to fetch trending content' });
  }
});

router.get('/popular', optionalAuth, popularCache, async (req, res) => {
  try {
    const { page = 1, category = 'all' } = req.query;

    const [moviesData, tvData] = await Promise.all([
      tmdbRequest('/movie/popular', { page }),
      tmdbRequest('/tv/popular', { page })
    ]);

    const movies = addCategoryTags(moviesData.results, 'movie');
    const tvShows = addCategoryTags(tvData.results, 'tv');

    let allContent = [...movies, ...tvShows].sort((a, b) => b.popularity - a.popularity);

    if (category !== 'all') {
      allContent = allContent.filter(item => item.category === category);
    }

    res.json({
      page: parseInt(page),
      results: allContent.slice(0, 20),
      total_pages: Math.max(moviesData.total_pages, tvData.total_pages),
      total_results: moviesData.total_results + tvData.total_results
    });
  } catch (error) {
    console.error('Error fetching popular content:', error);
    res.status(500).json({ error: 'Failed to fetch popular content' });
  }
});

router.get('/category/:category', optionalAuth, categoryCache, async (req, res) => {
  try {
    const { category } = req.params;
    const { page = 1 } = req.query;

    let content = [];

    const categoryParams = {
      k_drama: { with_origin_country: 'KR', with_original_language: 'ko' },
      anime: { with_origin_country: 'JP', with_original_language: 'ja' },
      bollywood: { with_origin_country: 'IN', with_original_language: 'hi' },
      south: { with_original_language: 'ta|te|ml|kn' },
      hollywood: { with_origin_country: 'US|GB|CA|AU' },
      web_series: {}
    };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    let totalPages = 1;
    let totalResults = 0;

    if (category === 'web_series') {
      const tvResponse = await tmdbRequest('/discover/tv', {
        page: pageNum,
        sort_by: 'vote_average.desc',
        'vote_count.gte': 100,
        ...categoryParams[category]
      });
      content = addCategoryTags(tvResponse.results, 'tv');
      totalPages = tvResponse.total_pages || 1;
      totalResults = tvResponse.total_results || content.length;
    } else if (category === 'k_drama') {
      const [movieResponse, tvResponse] = await Promise.all([
        tmdbRequest('/discover/movie', {
          page: pageNum,
          sort_by: 'vote_average.desc',
          'vote_count.gte': 100,
          ...categoryParams[category]
        }),
        tmdbRequest('/discover/tv', {
          page: pageNum,
          sort_by: 'vote_average.desc',
          'vote_count.gte': 100,
          ...categoryParams[category]
        })
      ]);
      const movies = addCategoryTags(movieResponse.results, 'movie');
      const tvShows = addCategoryTags(tvResponse.results, 'tv');
      content = [...movies, ...tvShows].sort((a, b) => b.vote_average - a.vote_average).slice(0, 20);
      totalPages = Math.max(movieResponse.total_pages || 1, tvResponse.total_pages || 1);
      totalResults = (movieResponse.total_results || 0) + (tvResponse.total_results || 0);
    } else {
      const movieResponse = await tmdbRequest('/discover/movie', {
        page: pageNum,
        sort_by: 'vote_average.desc',
        'vote_count.gte': 100,
        ...categoryParams[category]
      });
      content = addCategoryTags(movieResponse.results, 'movie');
      totalPages = movieResponse.total_pages || 1;
      totalResults = movieResponse.total_results || content.length;
    }

    res.json({
      page: pageNum,
      results: content,
      category,
      total_pages: totalPages,
      total_results: totalResults,
      has_more: pageNum < totalPages
    });
  } catch (error) {
    console.error('Error fetching category content:', error);
    res.status(500).json({ error: 'Failed to fetch category content' });
  }
});

router.get('/search', optionalAuth, searchCache, async (req, res) => {
  try {
    const { query: searchQuery, page = 1 } = req.query;

    if (!searchQuery) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const [moviesData, tvData] = await Promise.all([
      tmdbRequest('/search/movie', { query: searchQuery, page }),
      tmdbRequest('/search/tv', { query: searchQuery, page })
    ]);

    const movies = addCategoryTags(moviesData.results, 'movie');
    const tvShows = addCategoryTags(tvData.results, 'tv');

    const allContent = [...movies, ...tvShows].sort((a, b) => b.popularity - a.popularity);

    res.json({
      page: parseInt(page),
      results: allContent,
      total_pages: Math.max(moviesData.total_pages, tvData.total_pages),
      total_results: moviesData.total_results + tvData.total_results
    });
  } catch (error) {
    console.error('Error searching content:', error);
    res.status(500).json({ error: 'Failed to search content' });
  }
});

router.get('/genres/:type', genresCache, async (req, res) => {
  try {
    const { type } = req.params;

    if (!['movie', 'tv'].includes(type)) {
      return res.status(400).json({ error: 'Invalid content type' });
    }

    const data = await tmdbRequest(`/genre/${type}/list`);
    res.json(data);
  } catch (error) {
    console.error('Error fetching genres:', error);
    res.status(500).json({ error: 'Failed to fetch genres' });
  }
});

router.get('/discover/:type', optionalAuth, async (req, res) => {
  try {
    const { type } = req.params;
    const {
      page = 1,
      genre,
      year,
      sort_by = 'popularity.desc',
      vote_average_gte,
      vote_average_lte,
      category
    } = req.query;

    if (!['movie', 'tv'].includes(type)) {
      return res.status(400).json({ error: 'Invalid content type' });
    }

    let params = {
      page,
      sort_by,
      with_genres: genre,
      'vote_average.gte': vote_average_gte,
      'vote_average.lte': vote_average_lte
    };

    if (year) {
      if (type === 'movie') {
        params.year = year;
      } else {
        params.first_air_date_year = year;
      }
    }

    if (category) {
      const categoryParams = {
        k_drama: { with_origin_country: 'KR', with_original_language: 'ko' },
        anime: { with_origin_country: 'JP', with_original_language: 'ja' },
        bollywood: { with_origin_country: 'IN', with_original_language: 'hi' },
        south: { with_original_language: 'ta|te|ml|kn' },
        hollywood: { with_origin_country: 'US|GB|CA|AU' }
      };

      if (categoryParams[category]) {
        params = { ...params, ...categoryParams[category] };
      }
    }

    Object.keys(params).forEach(key => {
      if (params[key] === undefined) {
        delete params[key];
      }
    });

    const data = await tmdbRequest(`/discover/${type}`, params);

    const contentWithCategories = addCategoryTags(data.results, type);

    contentWithCategories.forEach(item => cacheContent(item, type));

    res.json({
      ...data,
      results: contentWithCategories
    });
  } catch (error) {
    console.error('Error discovering content:', error);
    res.status(500).json({ error: 'Failed to discover content' });
  }
});

router.get('/:type/:id', optionalAuth, movieDetailsCache, async (req, res) => {
  try {
    const { type, id } = req.params;

    if (!['movie', 'tv'].includes(type)) {
      return res.status(400).json({ error: 'Invalid content type' });
    }

    const data = await tmdbRequest(`/${type}/${id}`, {
      append_to_response: 'credits,videos,similar'
    });

    const contentWithCategory = {
      ...data,
      content_type: type,
      category: determineCategory(data, type)
    };

    await cacheContent(contentWithCategory, type);

    res.json(contentWithCategory);
  } catch (error) {
    console.error('Error fetching content details:', error);
    res.status(500).json({ error: 'Failed to fetch content details' });
  }
});

module.exports = router;
