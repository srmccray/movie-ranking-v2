"""Deterministic fixture-backed fake implementation of MovieMetadataPort."""

from __future__ import annotations

from datetime import date

from catalog.domain import CatalogMovie

_DEFAULT_FIXTURES: tuple[CatalogMovie, ...] = (
    CatalogMovie(
        693134,
        "Dune: Part Two",
        2024,
        "https://image.tmdb.org/t/p/w500/dune2.jpg",
        (878, 12),
        date(2024, 3, 1),
        166,
        8.2,
        "en",
    ),
    CatalogMovie(
        329865,
        "Arrival",
        2016,
        "https://image.tmdb.org/t/p/w500/arrival.jpg",
        (18, 878, 9648),
        date(2016, 11, 11),
        116,
        7.6,
        "en",
    ),
    CatalogMovie(
        335984,
        "Blade Runner 2049",
        2017,
        "https://image.tmdb.org/t/p/w500/br2049.jpg",
        (878, 18),
        date(2017, 10, 6),
        164,
        7.6,
        "en",
    ),
    CatalogMovie(
        496243,
        "Parasite",
        2019,
        "https://image.tmdb.org/t/p/w500/parasite.jpg",
        (35, 53, 18),
        date(2019, 5, 30),
        132,
        8.5,
        "ko",
    ),
    CatalogMovie(
        129,
        "Spirited Away",
        2001,
        "https://image.tmdb.org/t/p/w500/spirited.jpg",
        (16, 10751, 14),
        date(2001, 7, 20),
        125,
        8.5,
        "ja",
    ),
    CatalogMovie(
        238,
        "The Godfather",
        1972,
        "https://image.tmdb.org/t/p/w500/godfather.jpg",
        (18, 80),
        date(1972, 3, 24),
        175,
        8.7,
        "en",
    ),
    CatalogMovie(
        843,
        "In the Mood for Love",
        2000,
        "https://image.tmdb.org/t/p/w500/itmfl.jpg",
        (18, 10749),
        date(2000, 9, 29),
        98,
        8.1,
        "cn",
    ),
    CatalogMovie(
        76341,
        "Mad Max: Fury Road",
        2015,
        "https://image.tmdb.org/t/p/w500/madmax.jpg",
        (28, 12, 878),
        date(2015, 5, 15),
        120,
        7.6,
        "en",
    ),
    CatalogMovie(
        545611,
        "Everything Everywhere All at Once",
        2022,
        "https://image.tmdb.org/t/p/w500/eeaao.jpg",
        (28, 12, 878),
        date(2022, 3, 25),
        139,
        7.8,
        "en",
    ),
    CatalogMovie(
        872585,
        "Oppenheimer",
        2023,
        "https://image.tmdb.org/t/p/w500/oppenheimer.jpg",
        (18, 36),
        date(2023, 7, 21),
        181,
        8.1,
        "en",
    ),
    CatalogMovie(
        348,
        "Alien",
        1979,
        "https://image.tmdb.org/t/p/w500/alien.jpg",
        (27, 878),
        date(1979, 5, 25),
        117,
        8.2,
        "en",
    ),
    CatalogMovie(
        1091,
        "The Thing",
        1982,
        "https://image.tmdb.org/t/p/w500/thing.jpg",
        (27, 9648, 878),
        date(1982, 6, 25),
        109,
        8.1,
        "en",
    ),
    CatalogMovie(
        666277,
        "Past Lives",
        2023,
        "https://image.tmdb.org/t/p/w500/pastlives.jpg",
        (18, 10749),
        date(2023, 6, 2),
        106,
        7.8,
        "en",
    ),
    CatalogMovie(
        244786,
        "Whiplash",
        2014,
        "https://image.tmdb.org/t/p/w500/whiplash.jpg",
        (18, 10402),
        date(2014, 10, 10),
        107,
        8.4,
        "en",
    ),
    CatalogMovie(
        324857,
        "Spider-Man: Into the Spider-Verse",
        2018,
        "https://image.tmdb.org/t/p/w500/spiderverse.jpg",
        (16, 28, 12),
        date(2018, 12, 14),
        117,
        8.4,
        "en",
    ),
    CatalogMovie(
        603,
        "The Matrix",
        1999,
        "https://image.tmdb.org/t/p/w500/matrix.jpg",
        (28, 878),
        date(1999, 3, 31),
        136,
        8.2,
        "en",
    ),
)


class FakeMovieMetadataAdapter:
    """Offline fixture-backed implementation of MovieMetadataPort."""

    def __init__(self, fixtures: tuple[CatalogMovie, ...] = _DEFAULT_FIXTURES) -> None:
        self._by_id = {m.tmdb_id: m for m in fixtures}
        self._all = list(fixtures)

    async def search_movies(self, query: str, page: int = 1) -> list[CatalogMovie]:
        cleaned = query.strip().lower()
        if not cleaned:
            return []
        matches = [m for m in self._all if cleaned in m.title.lower()]
        page_size = 20
        start = max(0, (page - 1) * page_size)
        return matches[start : start + page_size]

    async def get_movie(self, tmdb_id: int) -> CatalogMovie | None:
        return self._by_id.get(tmdb_id)
