# hypervalues
An original political ideology test using a decision tree architecture to provide nuanced results based on your unique combination of political values.

## Attribution and changes

HyperValues is a modified version of [NeoValues](https://github.com/neomediavalist/neovalues) by neomediavalist, licensed under [CC BY-NC-SA 4.0](./LICENSE). This version is distributed under the same license.

## HyperAxes data

The figure, party, nation, house and body database, its flags, portraits and emblems, the compatibility map and the book list come from [HyperAxes](https://github.com/kiatheprogrammr/Hyperaxes) (code MIT, data CC BY 4.0). Pictures keep their own Wikimedia Commons licences; the per-file credits are in `media/credits.json`. `node tools/build_entities.js ../Hyperaxes` rebuilds `entities.js` (scores on all values, estimated from the ideologies both projects share), `world_data.js`, `books.js` and `media/`; `node tools/fetch_entity_media.js` fetches free pictures for entries HyperAxes had none for; `node tools/check_entities.js` checks the result.
