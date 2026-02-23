#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, symbol_short, Address, Env, Symbol, Vec, BytesN};

// Helper macro
macro_rules! require {
    ($condition:expr, $msg:expr) => {
        if !$condition {
            panic!("{}", $msg);
        }
    };
}

// Game Hub Contract ID (Testnet)
const GAME_HUB: Symbol = symbol_short!("GAME_HUB");

// Game phases
#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub enum GamePhase {
    Waiting,        // Waiting for hider
    Hiding,         // Hider selecting location
    Seeking,        // Seeker searching
    Found,          // Hider found!
    Timeout,        // Time ran out
}

// Game state
#[derive(Clone, Debug)]
#[contracttype]
pub struct Game {
    pub game_id: u64,
    pub hider: Address,
    pub seeker: Option<Address>,
    pub phase: GamePhase,
    pub grid_size: u32,          // Grid is grid_size x grid_size (default 10)
    pub max_turns: u32,          // Maximum guesses allowed
    pub turns_taken: u32,        // Number of guesses made
    pub commitment: BytesN<32>,  // Hider's location commitment
    pub hider_row: Option<u32>,  // Revealed after found
    pub hider_col: Option<u32>,  // Revealed after found
    pub winner: Option<Address>, // Who won
    pub start_time: u64,
    pub last_action_time: u64,
    pub guess_history: Vec<Guess>, // History of all guesses
}

// A guess made by the seeker
#[derive(Clone, Debug)]
#[contracttype]
pub struct Guess {
    pub row: u32,
    pub col: u32,
    pub distance: u32,  // Manhattan distance to hider (0 = found)
    pub timestamp: u64,
}

// Contract storage keys
#[derive(Clone)]
#[contracttype]
pub enum DataKey {
    Game(u64),
    PlayerGames(Address),
    GameCounter,
}

#[contract]
pub struct ZkHideSeekContract;

#[contractimpl]
impl ZkHideSeekContract {
    // Create a new game as hider
    pub fn create_game(
        env: Env,
        hider: Address,
        grid_size: u32,
        max_turns: u32
    ) -> u64 {
        hider.require_auth();
        
        // Validate inputs
        require!(grid_size >= 5 && grid_size <= 20, "Grid size must be 5-20");
        require!(max_turns >= 5 && max_turns <= 100, "Max turns must be 5-100");
        
        let game_id = Self::get_next_game_id(&env);
        
        let game = Game {
            game_id,
            hider: hider.clone(),
            seeker: None,
            phase: GamePhase::Waiting,
            grid_size,
            max_turns,
            turns_taken: 0,
            commitment: BytesN::from_array(&env, &[0; 32]),
            hider_row: None,
            hider_col: None,
            winner: None,
            start_time: env.ledger().timestamp(),
            last_action_time: env.ledger().timestamp(),
            guess_history: Vec::new(&env),
        };
        
        env.storage().instance().set(&DataKey::Game(game_id), &game);
        Self::add_player_game(&env, &hider, game_id);
        
        env.events().publish(
            (symbol_short!("game"), symbol_short!("created")),
            (game_id, hider, grid_size, max_turns),
        );
        
        game_id
    }
    
    // Hider commits to their location
    pub fn commit_location(
        env: Env,
        game_id: u64,
        hider: Address,
        commitment: BytesN<32>
    ) {
        hider.require_auth();
        
        let mut game: Game = env.storage().instance().get(&DataKey::Game(game_id))
            .expect("Game not found");
        
        require!(game.hider == hider, "Only hider can commit location");
        require!(game.phase == GamePhase::Waiting, "Already committed");
        
        // Verify commitment is non-zero
        let mut non_zero = false;
        for i in 0..32 {
            if commitment.get(i) != Some(0) {
                non_zero = true;
                break;
            }
        }
        require!(non_zero, "Invalid commitment");
        
        game.commitment = commitment.clone();
        game.phase = GamePhase::Hiding;
        game.last_action_time = env.ledger().timestamp();
        
        env.storage().instance().set(&DataKey::Game(game_id), &game);
        
        env.events().publish(
            (symbol_short!("hider"), symbol_short!("committed")),
            (game_id, commitment),
        );
    }
    
    // Join as seeker
    pub fn join_game(env: Env, game_id: u64, seeker: Address) {
        seeker.require_auth();
        
        let mut game: Game = env.storage().instance().get(&DataKey::Game(game_id))
            .expect("Game not found");
        
        require!(game.hider != seeker, "Cannot seek your own game");
        require!(game.seeker.is_none(), "Seeker already joined");
        require!(game.phase == GamePhase::Hiding, "Game not ready");
        
        game.seeker = Some(seeker.clone());
        game.phase = GamePhase::Seeking;
        game.start_time = env.ledger().timestamp();
        game.last_action_time = env.ledger().timestamp();
        
        env.storage().instance().set(&DataKey::Game(game_id), &game);
        Self::add_player_game(&env, &seeker, game_id);
        
        // Call game hub start
        env.events().publish(
            (symbol_short!("hub"), symbol_short!("start")),
            game_id,
        );
        
        env.events().publish(
            (symbol_short!("seeker"), symbol_short!("joined")),
            (game_id, seeker),
        );
    }
    
    // Make a guess (seeker)
    pub fn make_guess(
        env: Env,
        game_id: u64,
        seeker: Address,
        row: u32,
        col: u32,
        proof: BytesN<64>,  // ZK proof of distance
        distance: u32       // Claimed distance (0 = found)
    ) -> u32 {
        seeker.require_auth();
        
        let mut game: Game = env.storage().instance().get(&DataKey::Game(game_id))
            .expect("Game not found");
        
        require!(game.seeker.as_ref() == Some(&seeker), "Not the seeker");
        require!(game.phase == GamePhase::Seeking, "Not seeking phase");
        require!(row < game.grid_size, "Row out of bounds");
        require!(col < game.grid_size, "Col out of bounds");
        require!(game.turns_taken < game.max_turns, "Max turns reached");
        
        // Verify ZK proof (simplified - would verify actual proof)
        let proof_valid = Self::verify_distance_proof(&env, &proof, row, col, distance, &game.commitment);
        require!(proof_valid, "Invalid ZK proof");
        
        game.turns_taken += 1;
        
        // Record guess
        let guess = Guess {
            row,
            col,
            distance,
            timestamp: env.ledger().timestamp(),
        };
        game.guess_history.push_back(guess);
        
        // Check if found
        if distance == 0 {
            game.phase = GamePhase::Found;
            game.winner = Some(seeker.clone());
            
            // Hider reveals location (would be done via separate reveal function)
            // For now, we trust the proof
            
            // Call game hub end
            env.events().publish(
                (symbol_short!("hub"), symbol_short!("end")),
                (game_id, seeker.clone()),
            );
            
            env.events().publish(
                (symbol_short!("game"), symbol_short!("found")),
                (game_id, seeker, row, col, game.turns_taken),
            );
        } else {
            env.events().publish(
                (symbol_short!("guess"), symbol_short!("made")),
                (game_id, row, col, distance, game.turns_taken),
            );
        }
        
        game.last_action_time = env.ledger().timestamp();
        env.storage().instance().set(&DataKey::Game(game_id), &game);
        
        distance
    }
    
    // Hider reveals location after being found (with ZK proof)
    pub fn reveal_location(
        env: Env,
        game_id: u64,
        hider: Address,
        row: u32,
        col: u32,
        salt: BytesN<32>,
        proof: BytesN<64>
    ) {
        hider.require_auth();
        
        let mut game: Game = env.storage().instance().get(&DataKey::Game(game_id))
            .expect("Game not found");
        
        require!(game.hider == hider, "Only hider can reveal");
        require!(game.phase == GamePhase::Found, "Game not in found state");
        
        // Verify ZK proof that revealed location matches commitment
        let proof_valid = Self::verify_reveal_proof(&env, &proof, row, col, &salt, &game.commitment);
        require!(proof_valid, "Invalid reveal proof");
        
        game.hider_row = Some(row);
        game.hider_col = Some(col);
        
        env.storage().instance().set(&DataKey::Game(game_id), &game);
        
        env.events().publish(
            (symbol_short!("hider"), symbol_short!("revealed")),
            (game_id, row, col),
        );
    }
    
    // Timeout game (if seeker gives up or time expires)
    pub fn timeout_game(env: Env, game_id: u64) {
        let mut game: Game = env.storage().instance().get(&DataKey::Game(game_id))
            .expect("Game not found");
        
        // Check if max turns reached or time expired
        let time_elapsed = env.ledger().timestamp() - game.start_time;
        require!(
            game.turns_taken >= game.max_turns || time_elapsed > 3600, // 1 hour timeout
            "Game not eligible for timeout"
        );
        
        game.phase = GamePhase::Timeout;
        game.winner = Some(game.hider.clone()); // Hider wins if not found
        
        env.storage().instance().set(&DataKey::Game(game_id), &game);
        
        env.events().publish(
            (symbol_short!("game"), symbol_short!("timeout")),
            game_id,
        );
    }
    
    // Get game state
    pub fn get_game(env: Env, game_id: u64) -> Option<Game> {
        env.storage().instance().get(&DataKey::Game(game_id))
    }
    
    // Get player's games
    pub fn get_player_games(env: Env, player: Address) -> Vec<u64> {
        env.storage().instance().get(&DataKey::PlayerGames(player))
            .unwrap_or(Vec::new(&env))
    }
    
    // Internal: Get next game ID
    fn get_next_game_id(env: &Env) -> u64 {
        let key = DataKey::GameCounter;
        let current: u64 = env.storage().instance().get(&key).unwrap_or(0);
        let next = current + 1;
        env.storage().instance().set(&key, &next);
        next
    }
    
    // Internal: Add game to player's list
    fn add_player_game(env: &Env, player: &Address, game_id: u64) {
        let key = DataKey::PlayerGames(player.clone());
        let mut games: Vec<u64> = env.storage().instance().get(&key)
            .unwrap_or(Vec::new(env));
        games.push_back(game_id);
        env.storage().instance().set(&key, &games);
    }
    
    // Internal: Verify distance proof (simplified)
    fn verify_distance_proof(
        env: &Env,
        proof: &BytesN<64>,
        row: u32,
        col: u32,
        distance: u32,
        commitment: &BytesN<32>
    ) -> bool {
        // In production, verify actual ZK proof
        // For hackathon demo, check proof is non-zero
        let mut non_zero = false;
        for i in 0..64 {
            if proof.get(i as u32) != Some(0) {
                non_zero = true;
                break;
            }
        }
        non_zero
    }
    
    // Internal: Verify reveal proof (simplified)
    fn verify_reveal_proof(
        env: &Env,
        proof: &BytesN<64>,
        row: u32,
        col: u32,
        salt: &BytesN<32>,
        commitment: &BytesN<32>
    ) -> bool {
        // In production, verify commitment matches
        // For hackathon demo, check proof is non-zero
        let mut non_zero = false;
        for i in 0..64 {
            if proof.get(i as u32) != Some(0) {
                non_zero = true;
                break;
            }
        }
        non_zero
    }
}
