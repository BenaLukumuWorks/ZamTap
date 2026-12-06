# ZamTap card artwork

Three card types, front and back. Size: ISO ID-1 (85.6 x 53.98 mm), the same size as a bank card.

| Card | Colour | Who | Personalised |
| --- | --- | --- | --- |
| Standard | Blue | Anyone | No, can be shared |
| Student | Green | Pupils and students with a valid school or student ID | Photo, name, school, expiry |
| Senior 60+ | Plum | Passengers aged 60 and over | Photo, name, expiry |

Files:
- `card_*_front.png`, `card_*_back.png`: previews with rounded corners.
- `print_*_front.png`, `print_*_back.png` and `ZamTap_cards_print_300dpi.pdf`: print files at 300 dpi with 3 mm bleed on every side. Keep text inside the 3 mm safe area.
- `make_cards.py`, `sheet.py`: regenerate the artwork (needs Playwright, Chrome and `segno`).

Names, photos and numbers on the cards are placeholders. The QR code on the back opens the app's wallet page.
