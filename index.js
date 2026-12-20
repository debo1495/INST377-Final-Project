const express = require('express');
const bodyParser = require('body-parser');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

app.use(bodyParser.json());
app.use(express.static(__dirname + '/public'));

// Supabase connection
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY
);

// External crime data API
const crimeUrl = 'https://data.princegeorgescountymd.gov/resource/xjru-idbe.json';

const cities = [
    'College Park',
    'Greenbelt',
    'Hyattsville',
    'Riverdale Park',
    'Laurel',
    'Bowie'
];

// GET crime data from external API
app.get('/api/crimes', async (req, res) => {
    try {
        const days = Number(req.query.days || 30);

        if (![7, 30].includes(days)) {
            return res.status(400).json({
                message: 'Days must be 7 or 30'
            });
        }

        const cutoff = new Date();
        cutoff.setUTCDate(cutoff.getUTCDate() - days);

        const url = new URL(crimeUrl);

        url.searchParams.set(
            '$where',
            `date >= '${cutoff.toISOString().slice(0, 19)}'`
        );

        url.searchParams.set('$order', 'date DESC');
        url.searchParams.set('$limit', '5000');

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error('Crime API request failed');
        }

        const data = await response.json();
        res.json(data);

    } catch (error) {
        console.error(error);

        res.status(502).json({
            message: 'Unable to retrieve crime data'
        });
    }
});

// GET saved locations from Supabase
app.get('/api/locations', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('saved_locations')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        res.json(data);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Unable to retrieve locations'
        });
    }
});

// POST save a location to Supabase
app.post('/api/locations', async (req, res) => {
    try {
        const { location } = req.body;

        if (!cities.includes(location)) {
            return res.status(400).json({
                message: 'Please select a valid location'
            });
        }

        const { data, error } = await supabase
            .from('saved_locations')
            .upsert(
                { location: location },
                { onConflict: 'location' }
            )
            .select()
            .single();

        if (error) throw error;

        res.status(200).json(data);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Unable to save location'
        });
    }
});

// Start server locally
if (require.main === module && !process.env.VERCEL) {
    app.listen(port, () => {
        console.log(`Server running on port ${port}`);
    });
}

module.exports = app;