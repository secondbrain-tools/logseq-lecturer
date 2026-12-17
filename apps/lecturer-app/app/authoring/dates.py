"""The date format of a Lecture (suite-foundation, "Show the date of a Lecture in its date format")."""
from datetime import date

DATE_FORMATS = ('numeric', 'iso', 'long-de', 'long-en', 'month-year-de', 'month-year-en')
MONTHS = {
    'de': ('Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober',
           'November', 'Dezember'),
    'en': ('January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October',
           'November', 'December'),
}


def format_date(value: date, fmt: str) -> str:
    """Write a date in one of DATE_FORMATS; raise ValueError for another key."""
    if fmt == 'numeric':
        return f'{value.day:02d}.{value.month:02d}.{value.year}'
    if fmt == 'iso':
        return value.isoformat()
    if fmt in ('long-de', 'long-en', 'month-year-de', 'month-year-en'):
        month = MONTHS[fmt[-2:]][value.month - 1]
        if fmt == 'long-de':
            return f'{value.day}. {month} {value.year}'
        if fmt == 'long-en':
            return f'{value.day} {month} {value.year}'
        return f'{month} {value.year}'
    raise ValueError(fmt)
