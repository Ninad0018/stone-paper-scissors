const socket = io();
let currentRoom = null;
let isAIMode = false;
let playerScore = 0;
let opponentScore = 0;
const WIN_LIMIT = 3;

const images = {
    stone: 'images/stone.png',
    paper: 'images/paper.png',
    scissor: 'images/sciccer.png'
};

window.onload = () => {
    const params = new URLSearchParams(window.location.search);
    const room = params.get('room');
    if (room) {
        currentRoom = room.toUpperCase();
        document.getElementById('homeScreen').style.display = 'none';
        document.getElementById('multiplayerSetup').style.display = 'block';
        document.getElementById('createModeUI').style.display = 'none';
        document.getElementById('joinModeUI').style.display = 'block';
    }
};

function exitGame() {
    window.location.href = window.location.origin + window.location.pathname;
}

function generateFriendLink() {
    const code = Math.random().toString(36).substring(7).toUpperCase();
    currentRoom = code;
    socket.emit('createRoom', code);
    const link = window.location.origin + window.location.pathname + "?room=" + code;
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('multiplayerSetup').style.display = 'block';
    document.getElementById('shareLinkText').innerText = link;
}

function joinFromLink() {
    if (currentRoom) socket.emit('joinRoom', currentRoom);
}

function startAI() {
    isAIMode = true;
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('gameSection').style.display = 'block';
    document.getElementById('oppName').innerText = "BOT (AI)";
}

// SOCKET EVENTS
socket.on('gameStart', () => {
    document.getElementById('multiplayerSetup').style.display = 'none';
    document.getElementById('gameSection').style.display = 'block';
});

socket.on('statusUpdate', (msg) => {
    document.getElementById('status').innerText = msg;
});

socket.on('result', (moves) => {
    const myId = socket.id;
    const oppId = Object.keys(moves).find(id => id !== myId);
    document.getElementById('playerHand').classList.add('shake');
    document.getElementById('opponentHand').classList.add('opp-shake');
    setTimeout(() => calculateWinner(moves[myId], moves[oppId]), 1500);
});

function makeMove(move) {
    if (playerScore >= WIN_LIMIT || opponentScore >= WIN_LIMIT) return;
    document.getElementById('weaponBox').style.pointerEvents = "none";

    if (isAIMode) {
        document.getElementById('playerHand').classList.add('shake');
        document.getElementById('opponentHand').classList.add('opp-shake');
        setTimeout(() => {
            const botMove = ['stone', 'paper', 'scissor'][Math.floor(Math.random() * 3)];
            calculateWinner(move, botMove);
        }, 1500);
    } else {
        socket.emit('sendMove', { roomCode: currentRoom, move: move });
    }
}

function calculateWinner(p1, p2) {
    document.getElementById('playerHand').classList.remove('shake');
    document.getElementById('opponentHand').classList.remove('opp-shake');
    document.getElementById('playerHand').src = images[p1];
    document.getElementById('opponentHand').src = images[p2];

    if (p1 === p2) {
        document.getElementById('status').innerText = "DRAW!";
    } else if ((p1 === 'stone' && p2 === 'scissor') || (p1 === 'paper' && p2 === 'stone') || (p1 === 'scissor' && p2 === 'paper')) {
        playerScore++;
        document.getElementById('status').innerText = "YOU WIN ROUND!";
    } else {
        opponentScore++;
        document.getElementById('status').innerText = "OPPONENT WINS ROUND!";
    }

    document.getElementById('pScore').innerText = playerScore;
    document.getElementById('oScore').innerText = opponentScore;

    setTimeout(() => {
        if (playerScore >= WIN_LIMIT || opponentScore >= WIN_LIMIT) {
            document.getElementById('status').innerText = playerScore >= WIN_LIMIT ? "🏆 YOU WON THE MATCH!" : "💀 YOU LOST!";
            document.getElementById('rematchBtn').style.display = "block";
            document.getElementById('weaponBox').style.display = "none";
        } else {
            resetRound();
        }
    }, 2000);
}

function resetRound() {
    document.getElementById('weaponBox').style.pointerEvents = "auto";
    document.getElementById('status').innerText = "CHOOSE YOUR WEAPON!";
    document.getElementById('playerHand').src = images.stone;
    document.getElementById('opponentHand').src = images.stone;
}

function copyLink() {
    navigator.clipboard.writeText(document.getElementById('shareLinkText').innerText);
    alert("Link Copied!");
}