const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);

// Long distance/Online khelnyasathi CORS setting garjechi aahe
const io = new Server(server, {
    cors: {
        origin: "*", // Sarva locations la allow karnyaasathi
        methods: ["GET", "POST"]
    }
});

app.use(express.static(path.join(__dirname, 'public')));

let rooms = {};

io.on('connection', (socket) => {
    console.log('User Connected:', socket.id);

    socket.on('createRoom', (roomCode) => {
        socket.join(roomCode);
        rooms[roomCode] = { players: [socket.id], moves: {} };
    });

    socket.on('joinRoom', (roomCode) => {
        if (rooms[roomCode] && rooms[roomCode].players.length < 2) {
            socket.join(roomCode);
            rooms[roomCode].players.push(socket.id);
            io.to(roomCode).emit('gameStart');
        } else {
            socket.emit('errorMsg', 'INVALID CODE OR ROOM FULL!');
        }
    });

    socket.on('sendMove', ({ roomCode, move }) => {
        const room = rooms[roomCode];
        if (room) {
            room.moves[socket.id] = move;
            const players = room.players;
            const otherPlayerId = players.find(id => id !== socket.id);

            if (Object.keys(room.moves).length === 1) {
                socket.emit('statusUpdate', 'WAITING FOR OPPONENT...');
                if (otherPlayerId) {
                    io.to(otherPlayerId).emit('statusUpdate', 'OPPONENT MADE A PICK!');
                }
            }

            if (Object.keys(room.moves).length === 2) {
                io.to(roomCode).emit('result', room.moves);
                room.moves = {}; 
            }
        }
    });

    socket.on('disconnecting', () => {
        socket.rooms.forEach(room => {
            if (rooms[room]) {
                socket.to(room).emit('friendOffline', 'YOUR FRIEND LEFT THE GAME!');
                delete rooms[room];
            }
        });
    });
});

// Port setting - Online hosting sathi he khup mahatvache aahe
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));