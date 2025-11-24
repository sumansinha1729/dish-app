// 1. import required modules
const fs = require('fs');                // for reading/writing db.json and watching changes
const path = require('path');            // to build path to db.json
const express = require('express');      // web framework
const http = require('http');            // create server for socket.io
const { Server } = require('socket.io'); // socket.io server class
const cors = require('cors');            // to allow requests from frontend

// 2. setup express app and http server
const app = express();                   // create an Express app
const server = http.createServer(app);   // create an HTTP server from Express

// 3. setup Socket.IO
const io = new Server(server, {
  cors: { origin: '*' }                  // allow any origin for dev
});

// 4. middleware
app.use(cors());                         // enable CORS for all routes
app.use(express.json());                 // parse JSON request bodies

// 5. path to JSON "database"
const DB_PATH = path.join(__dirname, 'db.json');

// 6. helper: read DB (synchronous for simplicity)
function readDB() {
  const raw = fs.readFileSync(DB_PATH, 'utf8'); // read the file
  return JSON.parse(raw);                       // parse and return JS array
}

// 7. helper: write DB (synchronous)
function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8'); // write pretty JSON
}

// 8. API: get list of dishes
app.get('/api/dishes', (req, res) => {
  try {
    const dishes = readDB();            // read current db
    res.json(dishes);                   // return array
  } catch (err) {
    console.error('Error reading DB', err);
    res.status(500).json({ message: 'Failed to read DB' });
  }
});

// 9. API: toggle isPublished for a dish by dishId
app.post('/api/dishes/:dishId/toggle', (req, res) => {
  try {
    const dishId = req.params.dishId;   // extract id from URL
    const dishes = readDB();            // read db
    const idx = dishes.findIndex(d => d.dishId === dishId); // find dish
    if (idx === -1) {
      return res.status(404).json({ message: 'Dish not found' });
    }
    // toggle the flag
    dishes[idx].isPublished = !dishes[idx].isPublished;
    writeDB(dishes);                    // persist change

    // notify all connected clients about updated dish list
    io.emit('dishesUpdated', dishes);

    // return the updated dish object
    res.json(dishes[idx]);
  } catch (err) {
    console.error('Error toggling dish', err);
    res.status(500).json({ message: 'Failed to toggle dish' });
  }
});

// 10. Socket.IO connection event
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // when a client connects, immediately send current dishes
  try {
    const dishes = readDB();
    socket.emit('dishesUpdated', dishes);
  } catch (err) {
    console.error('Failed to send dishes to client', err);
  }

  // disconnect
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// 11. Watch db.json for external changes and emit updates
fs.watch(DB_PATH, (eventType) => {
  if (eventType === 'change' || eventType === 'rename') {
    try {
      const dishes = readDB();
      console.log('DB changed on disk — emitting update to clients');
      io.emit('dishesUpdated', dishes); // informs all dashboards
    } catch (err) {
      console.error('Error reading DB after change', err);
    }
  }
});

// 12. start server
const PORT = process.env.PORT || 4000; // default port
server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
