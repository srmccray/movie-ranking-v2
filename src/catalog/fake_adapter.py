"""Deterministic fixture-backed fake implementation of MovieMetadataPort."""

from __future__ import annotations

from datetime import date
from html import escape
from urllib.parse import quote

from catalog.domain import CatalogMovie


def make_svg_poster_data_uri(title: str, year: int | None, hue: int) -> str:
    """Build a deterministic inline SVG cinema poster data URI for offline mode."""
    safe_title = escape(title[:26])
    year_label = str(year) if year is not None else "FILM"
    accent = f"hsl({hue % 360}, 72%, 58%)"
    bg_dark = f"hsl({hue % 360}, 34%, 14%)"
    svg = (
        "<svg xmlns='http://www.w3.org/2000/svg' width='240' height='360' viewBox='0 0 240 360'>"
        f"<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>"
        f"<stop offset='0%' stop-color='{bg_dark}'/>"
        "<stop offset='100%' stop-color='#0b1020'/></linearGradient></defs>"
        "<rect width='240' height='360' rx='12' fill='url(#g)'/>"
        f"<rect x='16' y='20' width='208' height='6' rx='3' fill='{accent}'/>"
        "<circle cx='120' cy='140' r='44' fill='none' stroke='rgba(255,255,255,0.22)' "
        "stroke-width='3'/>"
        f"<text x='120' y='148' text-anchor='middle' fill='{accent}' "
        "font-family='system-ui,sans-serif' font-size='22' font-weight='700'>"
        f"{escape(year_label)}</text>"
        "<text x='120' y='265' text-anchor='middle' fill='#f8fafc' "
        "font-family='system-ui,sans-serif' font-size='15' font-weight='700'>"
        f"{safe_title}</text>"
        "<text x='120' y='325' text-anchor='middle' fill='#94a3b8' "
        "font-family='system-ui,sans-serif' font-size='11'>MOVIE RANKING</text>"
        "</svg>"
    )
    return f"data:image/svg+xml;utf8,{quote(svg)}"


def _fx(
    tmdb_id: int,
    title: str,
    year: int,
    genres: tuple[int, ...],
    rel: date,
    runtime: int,
    vote: float,
    lang: str,
    director: str,
    cast: tuple[str, ...],
    votes: int = 4200,
    budget: int = 45_000_000,
    revenue: int = 210_000_000,
) -> CatalogMovie:
    return CatalogMovie(
        tmdb_id=tmdb_id,
        title=title,
        year=year,
        poster_url=make_svg_poster_data_uri(title, year, tmdb_id),
        genre_ids=genres,
        release_date=rel,
        runtime_minutes=runtime,
        vote_average=vote,
        original_language=lang,
        vote_count=votes,
        overview=f"{title} ({year}), directed by {director}.",
        tagline=f"A {year} feature by {director}.",
        imdb_id=f"tt{tmdb_id:07d}",
        budget=budget,
        revenue=revenue,
        director=director,
        top_cast=cast,
    )


_DEFAULT_FIXTURES: tuple[CatalogMovie, ...] = (
    _fx(
        693134,
        "Dune: Part Two",
        2024,
        (878, 12),
        date(2024, 3, 1),
        166,
        8.2,
        "en",
        "Denis Villeneuve",
        ("Timothee Chalamet", "Zendaya", "Rebecca Ferguson"),
        5800,
        190_000_000,
        714_000_000,
    ),
    _fx(
        329865,
        "Arrival",
        2016,
        (18, 878, 9648),
        date(2016, 11, 11),
        116,
        7.6,
        "en",
        "Denis Villeneuve",
        ("Amy Adams", "Jeremy Renner", "Forest Whitaker"),
        17500,
        47_000_000,
        203_000_000,
    ),
    _fx(
        335984,
        "Blade Runner 2049",
        2017,
        (878, 18),
        date(2017, 10, 6),
        164,
        7.6,
        "en",
        "Denis Villeneuve",
        ("Ryan Gosling", "Harrison Ford", "Ana de Armas"),
        13400,
        150_000_000,
        267_000_000,
    ),
    _fx(
        496243,
        "Parasite",
        2019,
        (35, 53, 18),
        date(2019, 5, 30),
        132,
        8.5,
        "ko",
        "Bong Joon-ho",
        ("Song Kang-ho", "Lee Sun-kyun", "Cho Yeo-jeong"),
        18000,
        11_400_000,
        258_000_000,
    ),
    _fx(
        129,
        "Spirited Away",
        2001,
        (16, 10751, 14),
        date(2001, 7, 20),
        125,
        8.5,
        "ja",
        "Hayao Miyazaki",
        ("Rumi Hiiragi", "Miyu Irino", "Mari Natsuki"),
        16200,
        19_000_000,
        395_000_000,
    ),
    _fx(
        238,
        "The Godfather",
        1972,
        (18, 80),
        date(1972, 3, 24),
        175,
        8.7,
        "en",
        "Francis Ford Coppola",
        ("Marlon Brando", "Al Pacino", "James Caan"),
        20400,
        6_000_000,
        246_000_000,
    ),
    _fx(
        843,
        "In the Mood for Love",
        2000,
        (18, 10749),
        date(2000, 9, 29),
        98,
        8.1,
        "cn",
        "Wong Kar-wai",
        ("Tony Leung Chiu-wai", "Maggie Cheung"),
        2700,
    ),
    _fx(
        76341,
        "Mad Max: Fury Road",
        2015,
        (28, 12, 878),
        date(2015, 5, 15),
        120,
        7.6,
        "en",
        "George Miller",
        ("Tom Hardy", "Charlize Theron", "Nicholas Hoult"),
        22300,
        150_000_000,
        380_000_000,
    ),
    _fx(
        545611,
        "Everything Everywhere All at Once",
        2022,
        (28, 12, 878),
        date(2022, 3, 25),
        139,
        7.8,
        "en",
        "Daniel Kwan",
        ("Michelle Yeoh", "Stephanie Hsu", "Ke Huy Quan"),
        6400,
        25_000_000,
        143_000_000,
    ),
    _fx(
        872585,
        "Oppenheimer",
        2023,
        (18, 36),
        date(2023, 7, 21),
        181,
        8.1,
        "en",
        "Christopher Nolan",
        ("Cillian Murphy", "Emily Blunt", "Matt Damon"),
        9100,
        100_000_000,
        975_000_000,
    ),
    _fx(
        348,
        "Alien",
        1979,
        (27, 878),
        date(1979, 5, 25),
        117,
        8.2,
        "en",
        "Ridley Scott",
        ("Sigourney Weaver", "Tom Skerritt"),
        14500,
        11_000_000,
        108_000_000,
    ),
    _fx(
        1091,
        "The Thing",
        1982,
        (27, 9648, 878),
        date(1982, 6, 25),
        109,
        8.1,
        "en",
        "John Carpenter",
        ("Kurt Russell", "Wilford Brimley"),
        6900,
        15_000_000,
        19_600_000,
    ),
    _fx(
        666277,
        "Past Lives",
        2023,
        (18, 10749),
        date(2023, 6, 2),
        106,
        7.8,
        "en",
        "Celine Song",
        ("Greta Lee", "Teo Yoo", "John Magaro"),
        1700,
        12_000_000,
        42_000_000,
    ),
    _fx(
        244786,
        "Whiplash",
        2014,
        (18, 10402),
        date(2014, 10, 10),
        107,
        8.4,
        "en",
        "Damien Chazelle",
        ("Miles Teller", "J.K. Simmons"),
        15000,
        3_300_000,
        49_000_000,
    ),
    _fx(
        324857,
        "Spider-Man: Into the Spider-Verse",
        2018,
        (16, 28, 12),
        date(2018, 12, 14),
        117,
        8.4,
        "en",
        "Bob Persichetti",
        ("Shameik Moore", "Jake Johnson", "Hailee Steinfeld"),
        15500,
        90_000_000,
        384_000_000,
    ),
    _fx(
        603,
        "The Matrix",
        1999,
        (28, 878),
        date(1999, 3, 31),
        136,
        8.2,
        "en",
        "Lana Wachowski",
        ("Keanu Reeves", "Laurence Fishburne", "Carrie-Anne Moss"),
        25400,
        63_000_000,
        467_000_000,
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
