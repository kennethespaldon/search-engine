SEARCH ENGINE
UCI CS 121 - Information Retrieval, Assignment 3
Godspeed - Harry Lwin, Kenneth Espaldon, Gerome Monforte Fevidal

OVERVIEW
This project builds a disk-based inverted index from the DEV web-page corpus and provides both a 
command-line search engine and a Flask-based Web GUI. Search uses BM25-style TF-IDF ranking with 
document-length normalization, additional weight for terms found in titles, headings, and bold text, 
and a small boost for shorter URLs. The engine uses AND matching first and includes OR matches when 
fewer than 10 documents match all indexed query terms.

The optimized reader uses a sparse lookup: it keeps every 256th term as a checkpoint in memory and 
reads the remaining lookup entries from disk.

REQUIREMENTS
- Python 3
- beautifulsoup4
- lxml
- nltk
- flask

Install the required packages:

    python -m pip install beautifulsoup4 lxml nltk flask

For memory usage testing, also install psutil.

    python -m pip install psutil

DATASET
Place the provided DEV folder in the project directory, next to
'disk_indexer.py'. For example:

    search-engine/
        DEV/
        disk_indexer.py
        build_lookup.py
        build_sparse_lookup.py
        sparse_index_reader.py
        search.py
        app.py
        templates/
        static/

BUILDING THE INDEX
Run these commands in order from the project directory:

    python disk_indexer.py
    python build_lookup.py
    python build_sparse_lookup.py

1. disk_indexer.py creates partial inverted indexes and merges them into
   output/merged_index.jsonl. It also writes output/doc_urls.json.
2. build_lookup.py creates output/term_offsets.jsonl, which records each term
   and the byte offset of its posting list in the merged index.
3. build_sparse_lookup.py creates output/sparse_offsets.jsonl, retaining a
   checkpoint for every 256 terms to reduce memory usage during search.

The search engine also generates output/doc_lengths.json when needed for document-length normalization.

INDEX STATISTICS
To display document counts, unique-term counts, and index size, run:

    python index_stats.py

SEARCHING IN TERMINAL 
After building the index, start the search prompt:

    python search.py

Type a query and press Enter. The program returns up to 10 matching URLs,
ranked by relevance. Enter an empty query or type 'quit' to exit.

WEB GUI
Start the Flask web application:

    python app.py

Open the following address in a web browser:

    http://127.0.0.1:5000

The Web GUI allows users to enter search queries, view ranked results, open matching URLs, and see relevance
scores and query execution times.

The interface uses: 
 - app.py: Flask backend and search API

 - templates/index.html: Webpage structure

 - static/style.css: Interface design

 - static/app.js: Search interactions and result display

RANKING
Search results are ranked using a BM25-style TF-IDF scoring algorithm. The ranking considers term frequency, 
inverse document frequency, document length, and additional bonuses for terms found in titles, headings, and bold 
text. A small URL-depth boost is also applied to favor shorter URLs.

The engine uses AND matching first and adds OR candidates when fewer than 10 documents match all indexed query terms.

PERFORMANCE AND TESTING
To measure query execution times, run:

    python benchmark.py

To measure memory usage and startup time, run:

    python memory_test.py

NOTES
- Run all commands from the project's root directory.
- Index generation may take time on the full DEV corpus.
- The inverted index is stored on disk instead of being loaded entirely into RAM.
- The search engine uses SparseIndexReader for memory-efficient lookup.
- The Flask Web GUI runs locally. 