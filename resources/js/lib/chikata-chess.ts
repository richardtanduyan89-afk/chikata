export type ChessColor = 'w' | 'b';
export type ChessPieceType = 'p' | 'r' | 'n' | 'b' | 'q' | 'k';

export interface ChessPiece {
    color: ChessColor;
    type: ChessPieceType;
}

export type ChessBoard = (ChessPiece | null)[];

export const PIECE_GLYPHS: Record<ChessColor, Record<ChessPieceType, string>> = {
    w: {
        k: '♔\uFE0E',
        q: '♕\uFE0E',
        r: '♖\uFE0E',
        b: '♗\uFE0E',
        n: '♘\uFE0E',
        p: '♙\uFE0E',
    },
    b: {
        k: '♚\uFE0E',
        q: '♛\uFE0E',
        r: '♜\uFE0E',
        b: '♝\uFE0E',
        n: '♞\uFE0E',
        p: '♟\uFE0E',
    },
};

export function createInitialChessBoard(): ChessBoard {
    const board: ChessBoard = Array<ChessPiece | null>(64).fill(null);
    const backRank: ChessPieceType[] = [
        'r',
        'n',
        'b',
        'q',
        'k',
        'b',
        'n',
        'r',
    ];

    for (let col = 0; col < 8; col++) {
        board[col] = { color: 'b', type: backRank[col] };
        board[8 + col] = { color: 'b', type: 'p' };
        board[48 + col] = { color: 'w', type: 'p' };
        board[56 + col] = { color: 'w', type: backRank[col] };
    }

    return board;
}

function inBounds(r: number, c: number): boolean {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function pseudoLegalMoves(board: ChessBoard, from: number): number[] {
    const piece = board[from];
    if (!piece) {
        return [];
    }

    const r = Math.floor(from / 8);
    const c = from % 8;
    const moves: number[] = [];

    const addSlide = (dirs: [number, number][]) => {
        for (const [dr, dc] of dirs) {
            let nr = r + dr;
            let nc = c + dc;
            while (inBounds(nr, nc)) {
                const idx = nr * 8 + nc;
                const target = board[idx];
                if (!target) {
                    moves.push(idx);
                } else {
                    if (target.color !== piece.color) {
                        moves.push(idx);
                    }
                    break;
                }
                nr += dr;
                nc += dc;
            }
        }
    };

    if (piece.type === 'p') {
        const dir = piece.color === 'w' ? -1 : 1;
        const startRow = piece.color === 'w' ? 6 : 1;

        if (inBounds(r + dir, c) && !board[(r + dir) * 8 + c]) {
            moves.push((r + dir) * 8 + c);
            if (r === startRow && !board[(r + dir * 2) * 8 + c]) {
                moves.push((r + dir * 2) * 8 + c);
            }
        }

        for (const dc of [-1, 1]) {
            if (inBounds(r + dir, c + dc)) {
                const idx = (r + dir) * 8 + (c + dc);
                const target = board[idx];
                if (target && target.color !== piece.color) {
                    moves.push(idx);
                }
            }
        }
    } else if (piece.type === 'n') {
        const jumps: [number, number][] = [
            [-2, -1],
            [-2, 1],
            [-1, -2],
            [-1, 2],
            [1, -2],
            [1, 2],
            [2, -1],
            [2, 1],
        ];
        for (const [dr, dc] of jumps) {
            const nr = r + dr;
            const nc = c + dc;
            if (inBounds(nr, nc)) {
                const target = board[nr * 8 + nc];
                if (!target || target.color !== piece.color) {
                    moves.push(nr * 8 + nc);
                }
            }
        }
    } else if (piece.type === 'b') {
        addSlide([
            [-1, -1],
            [-1, 1],
            [1, -1],
            [1, 1],
        ]);
    } else if (piece.type === 'r') {
        addSlide([
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
        ]);
    } else if (piece.type === 'q') {
        addSlide([
            [-1, -1],
            [-1, 1],
            [1, -1],
            [1, 1],
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
        ]);
    } else if (piece.type === 'k') {
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) {
                    continue;
                }
                const nr = r + dr;
                const nc = c + dc;
                if (inBounds(nr, nc)) {
                    const target = board[nr * 8 + nc];
                    if (!target || target.color !== piece.color) {
                        moves.push(nr * 8 + nc);
                    }
                }
            }
        }
    }

    return moves;
}

export function applyChessMove(
    board: ChessBoard,
    from: number,
    to: number,
): ChessBoard {
    const next = [...board];
    const moving = next[from];
    if (!moving) {
        return next;
    }

    const toRow = Math.floor(to / 8);
    const promoted: ChessPiece =
        moving.type === 'p' && (toRow === 0 || toRow === 7)
            ? { color: moving.color, type: 'q' }
            : moving;

    next[to] = promoted;
    next[from] = null;
    return next;
}

export function isKingInCheck(board: ChessBoard, color: ChessColor): boolean {
    const kingIdx = board.findIndex(
        (piece) => piece?.color === color && piece.type === 'k',
    );
    if (kingIdx === -1) {
        return true;
    }

    const opponent: ChessColor = color === 'w' ? 'b' : 'w';
    for (let i = 0; i < 64; i++) {
        if (board[i]?.color === opponent) {
            if (pseudoLegalMoves(board, i).includes(kingIdx)) {
                return true;
            }
        }
    }

    return false;
}

export function getLegalChessMoves(board: ChessBoard, from: number): number[] {
    const piece = board[from];
    if (!piece) {
        return [];
    }

    return pseudoLegalMoves(board, from).filter((to) => {
        const next = applyChessMove(board, from, to);
        return !isKingInCheck(next, piece.color);
    });
}

export function evaluateChessStatus(
    board: ChessBoard,
    nextTurn: ChessColor,
): { inCheck: boolean; winner: ChessColor | 'draw' | null } {
    const inCheck = isKingInCheck(board, nextTurn);

    for (let i = 0; i < 64; i++) {
        if (board[i]?.color === nextTurn) {
            if (getLegalChessMoves(board, i).length > 0) {
                return { inCheck, winner: null };
            }
        }
    }

    if (inCheck) {
        return { inCheck: true, winner: nextTurn === 'w' ? 'b' : 'w' };
    }

    return { inCheck: false, winner: 'draw' };
}
