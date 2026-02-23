// ZK Hide and Seek Circuit - Noir
// Proves that a seeker found the hider without revealing the location

use dep::std;

// Grid is 10x10 = 100 cells
// Hider commits to a location (row, col)
// Seeker proves they found the hider

// Commit to a location (row, col) with a secret salt
fn commit_location(row: u8, col: u8, salt: Field) -> Field {
    // Bounds check
    assert(row < 10);
    assert(col < 10);
    
    // Poseidon hash of location + salt
    let inputs: [Field; 3] = [row as Field, col as Field, salt];
    std::hash::poseidon2::Poseidon2::hash(inputs, salt)
}

// Prove that seeker's guess matches hider's location
fn prove_found(
    hider_row: u8,      // private: hider's actual row
    hider_col: u8,      // private: hider's actual col
    hider_salt: Field,  // private: hider's secret salt
    seeker_row: u8,     // public: seeker's guess row
    seeker_col: u8,     // public: seeker's guess col
    commitment: Field   // public: the hider's commitment
) -> bool {
    // Verify hider's location is valid
    assert(hider_row < 10);
    assert(hider_col < 10);
    
    // Verify seeker's guess is valid
    assert(seeker_row < 10);
    assert(seeker_col < 10);
    
    // Verify commitment matches
    let computed = commit_location(hider_row, hider_col, hider_salt);
    assert(computed == commitment);
    
    // Check if seeker found hider
    hider_row == seeker_row & hider_col == seeker_col
}

// Prove that seeker did NOT find hider (for revealing distance/hint)
fn prove_not_found(
    hider_row: u8,
    hider_col: u8,
    hider_salt: Field,
    seeker_row: u8,
    seeker_col: u8,
    commitment: Field
) -> u8 {
    // Verify commitment
    let computed = commit_location(hider_row, hider_col, hider_salt);
    assert(computed == commitment);
    
    // Calculate Manhattan distance
    let row_diff = if hider_row > seeker_row {
        hider_row - seeker_row
    } else {
        seeker_row - hider_row
    };
    
    let col_diff = if hider_col > seeker_col {
        hider_col - seeker_col
    } else {
        seeker_col - hider_col
    };
    
    row_diff + col_diff
}

// Main circuit entry point
fn main(
    // Private inputs (only hider knows these)
    hider_row: u8,
    hider_col: u8,
    hider_salt: Field,
    
    // Public inputs (visible to all)
    seeker_row: pub u8,
    seeker_col: pub u8,
    commitment: pub Field,
    is_found: pub bool  // true = found, false = give hint
) -> pub u8 {
    if is_found {
        let found = prove_found(hider_row, hider_col, hider_salt, seeker_row, seeker_col, commitment);
        if found {
            0  // Distance 0 = found!
        } else {
            255  // Invalid - claimed found but not actually found
        }
    } else {
        // Return distance as hint
        prove_not_found(hider_row, hider_col, hider_salt, seeker_row, seeker_col, commitment)
    }
}

// Verify commitment without revealing location
fn verify_commitment(
    row: u8,
    col: u8,
    salt: Field,
    expected: Field
) -> bool {
    commit_location(row, col, salt) == expected
}

#[test]
fn test_commit_location() {
    let row = 5;
    let col = 7;
    let salt = 12345;
    
    let commitment = commit_location(row, col, salt);
    
    // Same inputs = same commitment
    let commitment2 = commit_location(row, col, salt);
    assert(commitment == commitment2);
    
    // Different salt = different commitment
    let commitment3 = commit_location(row, col, 99999);
    assert(commitment != commitment3);
}

#[test]
fn test_prove_found() {
    let hider_row = 3;
    let hider_col = 4;
    let salt = 12345;
    
    let commitment = commit_location(hider_row, hider_col, salt);
    
    // Correct guess
    let found = prove_found(hider_row, hider_col, salt, 3, 4, commitment);
    assert(found == true);
    
    // Wrong guess
    let not_found = prove_found(hider_row, hider_col, salt, 1, 1, commitment);
    assert(not_found == false);
}

#[test]
fn test_prove_not_found() {
    let hider_row = 5;
    let hider_col = 5;
    let salt = 12345;
    
    let commitment = commit_location(hider_row, hider_col, salt);
    
    // Distance should be |5-3| + |5-2| = 2 + 3 = 5
    let distance = prove_not_found(hider_row, hider_col, salt, 3, 2, commitment);
    assert(distance == 5);
    
    // Same position = distance 0
    let distance0 = prove_not_found(hider_row, hider_col, salt, 5, 5, commitment);
    assert(distance0 == 0);
}
