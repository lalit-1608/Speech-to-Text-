const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
require('dotenv').config();
require('./Models/db'); // Your mongoose connection file

const AuthRouter = require('./Routes/AuthRouter');
const ProfileRouter = require('./Routes/ProfileRouter');
const TranscriptionRouter = require('./Routes/TranscriptionRouter')

const app = express();
const PORT = process.env.PORT || 8080;

app.use(bodyParser.json());
app.use(cors());

app.get('/ping', (req, res) => res.send('PONG'));

app.use('/api/v1/auth', AuthRouter);
app.use('/api/v1', ProfileRouter);
app.use('/api/v1', TranscriptionRouter);

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
