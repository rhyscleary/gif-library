import { useCallback, useRef, useState } from 'react';
import './App.css';
import { SearchBar } from './components/input/SearchBar';
import axios from 'axios';
import { GifCard } from './components/cards/GifCard';
import { ErrorState } from './components/states/ErrorState';

// Types of status states
type Status = "loading" | "success" | "empty" | "error" | "idle";

const API_KEY = process.env.REACT_APP_GIPHY_API_KEY;

function App() {
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [query, setQuery] = useState<string>('');
  const [status, setStatus] = useState<Status>("idle");
  const [results, setResults] = useState<any[]>([]);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [relatedTags, setRelatedTags] = useState<string[]>([]);

  // States used to coordinate loading
  const [batchLoadedCount, setBatchLoadedCount] = useState(0);
  const [currentBatchSize, setCurrentBatchSize] = useState(0);
  
  // Tracks if a request to load more GIFs is in progress
  const isLoadingMoreRef = useRef(false);

  // Observer for infinite scrolling
  const observer = useRef<IntersectionObserver | null>(null);

  /**
   * Fetch GIFs from Giphy Search API
   * @param query - The santised query to search for
   * @param offset - The index to return results from
   * @returns List of GIFs and pagination info - Promise<{
      gifs: any[];
      pagination: {
        total_count: number;
      }
   */
  const fetchGifs = async (query: string, offset = 0): Promise<{
    gifs: any[];
    pagination: {
      total_count: number;
    }
  }> => {
    const response = await axios.get(`https://api.giphy.com/v1/gifs/search`, {
      params: {
        // eslint-disable-next-line camelcase
        api_key: API_KEY,
        q: query,
        offset: offset,
        limit: 15,
      },
    });

    return {
      gifs: response.data.data || [],
      pagination: response.data.pagination,
    };
  };

  /**
   * Fetch related tags from Giphy related API
   * @param term - The search term used to fetch tags
   * @returns Promise<string[]> - A list of related tags
   */
  const fetchRelatedTags = async (term: string): Promise<string[]> => {
    const response = await axios.get(`https://api.giphy.com/v1/tags/related/${term}`,
      { params: {
        // eslint-disable-next-line camelcase 
        api_key: API_KEY 
      }}
    );

    return response.data.data?.map((term: any) => term.name) || [];
  };

  /**
   * Handles searching for GIFs
   * @param rawQuery - The raw input form the search bar
   * @returns Promise<void>
   */
  const handleSearch = async (rawQuery: string): Promise<void> => {
    // sanitise the query
    const sanitisedQuery = rawQuery.trim().replace(/\s+/g, " ");

    if (!sanitisedQuery) return;

    setQuery(sanitisedQuery);
    setHasSearched(true);
    setStatus("loading");

    try {
      // fetch GIFs and related tags
      const [{ gifs, pagination }, tags] = await Promise.all([
        fetchGifs(sanitisedQuery, 0),
        fetchRelatedTags(sanitisedQuery),
      ]);

      setCurrentBatchSize(gifs.length);
      setBatchLoadedCount(0);

      setResults(gifs);
      setRelatedTags(tags);
      setHasMore(pagination.total_count > gifs.length);
      setStatus(gifs.length ? "success" : "empty");
    } catch {
      setStatus("error");
    }
  };

  /**
   * Handles the loading of more GIFs onto the screen
   * @returns Promise<void>
   */
  const handleLoadMore = async (): Promise<void> => {
    if (isLoadingMoreRef.current || !hasMore) return;

    isLoadingMoreRef.current = true;
    setLoadingMore(true);
    
    try {
      const { gifs, pagination } = await fetchGifs(query, results.length);

      // reset batch and update results with new data
      setCurrentBatchSize(gifs.length);
      setBatchLoadedCount(0);
      setResults((previous) => [...previous, ...gifs]);

      const totalLoaded = results.length + gifs.length;
      setHasMore(totalLoaded < pagination.total_count);
    } catch (error) {
      console.error("Loading gifs failed:", error);
    } finally {
      setLoadingMore(false);
      isLoadingMoreRef.current = false;
    }
  };

  /**
   * Observes the div at the bottom of the grid
   * Loads more GIFs on the following conditions:
   * - All current GIFs are loaded
   * - No fetching is taking place
   * - More results exist
   */
  const lastElementRef = useCallback((node: HTMLDivElement | null) => {
    if (status !== "success" || loadingMore || batchLoadedCount < currentBatchSize) return;

    if (observer.current) observer.current.disconnect();

    observer.current = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !isLoadingMoreRef.current) {
          handleLoadMore();
        }
      }, {
        rootMargin: "400px",
      }
    );

    if (node) observer.current.observe(node);
  }, [status, loadingMore, hasMore, query, batchLoadedCount, currentBatchSize]);


  return (
    <div className="app">
      <header className={`app-header ${hasSearched ? "searched" : ""}`}>
        <div className="header-container">
          <div className="logo">
            <img src="/giphy-logo.png" />
          </div>

          <div className="search-container">
            {!hasSearched && (
              <h1 className="caption">All GIFs In One Place</h1>
            )}

            <SearchBar
              value={query}
              onChange={setQuery}
              onSearch={() => {
                handleSearch(query);
              }}
              placeholder="Search for a GIF..."
            />
          </div>
        </div>
      </header>

      <main className="main-layout">
        {relatedTags.length > 0 && (
          <div className="related-tags-container">
            {relatedTags.map((tag) => (
              <button
                key={tag}
                className="related-tag"
                onClick={() => {
                  setQuery(tag);
                  handleSearch(tag);
                }}
              >
                {tag}
              </button>
            ))}
          </div>
        )}

        {status === "loading" && (
          <div className="loading-container">
            <span className="spinner" />
          </div>
        )}

        {status === "success" && (
          <>
            <div className="gif-grid-container">
              <div className="gif-grid">
                {results.map((gif, index) => (
                  <GifCard
                    key={`${gif.id}-${index}`}
                    title={gif.title ?? "Untitled"}
                    alt={gif.alt_text ?? ""}
                    imageUrl={gif.images?.fixed_width?.url}
                    siteUrl={gif.url}
                    onLoad={() => setBatchLoadedCount(count => count + 1)}
                  />
                ))}
              </div>
            </div>
          </>
        )}

        {status === "empty" && (
          <div className="empty-container">
            <p>No results found.</p>
          </div>
        )}

        {status === "error" && (
          <ErrorState onRetry={() => handleSearch(query)} />
        )}

        {status === "success" && (
          <div ref={lastElementRef} style={{ height: "20px" }}>
            {(loadingMore || (batchLoadedCount < currentBatchSize)) && (
              <span className="spinner" />
            )}
          </div>
        )}
      </main>

    </div>
  );
}

export default App;