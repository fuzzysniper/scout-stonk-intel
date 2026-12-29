export default {
  "source": "https://github.com/pump-fun/pump-public-docs/tree/e244b35ba70864c029411e81ed1bbd4dee4d2926",
  "scope": "Selected account layout facts; pinned docs, not a deployment attestation.",
  "feesidl": {
    "program": "pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ",
    "accounts": [
      {
        "name": "SharingConfig",
        "discriminator": [
          216,
          74,
          9,
          0,
          56,
          140,
          93,
          75
        ]
      }
    ],
    "types": [
      {
        "name": "ConfigStatus",
        "type": {
          "kind": "enum",
          "variants": [
            {
              "name": "Paused"
            },
            {
              "name": "Active"
            }
          ]
        }
      },
      {
        "name": "Shareholder",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "address",
              "type": "pubkey"
            },
            {
              "name": "share_bps",
              "type": "u16"
            }
          ]
        }
      },
      {
        "name": "SharingConfig",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "bump",
              "type": "u8"
            },
            {
              "name": "version",
              "type": "u8"
            },
            {
              "name": "status",
              "type": {
                "defined": {
                  "name": "ConfigStatus"
                }
              }
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "admin",
              "type": "pubkey"
            },
            {
              "name": "admin_revoked",
              "type": "bool"
            },
            {
              "name": "shareholders",
              "type": {
                "vec": {
                  "defined": {
                    "name": "Shareholder"
                  }
                }
              }
            }
          ]
        }
      }
    ]
  },
  "pumpidl": {
    "program": "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P",
    "accounts": [
      {
        "name": "BondingCurve",
        "discriminator": [
          23,
          183,
          248,
          55,
          96,
          216,
          172,
          96
        ]
      }
    ],
    "types": [
      {
        "name": "BondingCurve",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "virtual_token_reserves",
              "type": "u64"
            },
            {
              "name": "virtual_quote_reserves",
              "type": "u64"
            },
            {
              "name": "real_token_reserves",
              "type": "u64"
            },
            {
              "name": "real_quote_reserves",
              "type": "u64"
            },
            {
              "name": "token_total_supply",
              "type": "u64"
            },
            {
              "name": "complete",
              "type": "bool"
            },
            {
              "name": "creator",
              "type": "pubkey"
            },
            {
              "name": "is_mayhem_mode",
              "type": "bool"
            },
            {
              "name": "is_cashback_coin",
              "type": "bool"
            },
            {
              "name": "quote_mint",
              "type": "pubkey"
            },
            {
              "name": "creator_fee_bps",
              "type": "u64"
            },
            {
              "name": "can_edit_creator_fee",
              "type": "bool"
            },
            {
              "name": "is_holder_reward",
              "type": "bool"
            },
            {
              "name": "creator_fee",
              "type": "u64"
            },
            {
              "name": "protocol_fees",
              "type": "u64"
            },
            {
              "name": "depth",
              "type": "u8"
            },
            {
              "name": "initial_virtual_quote_reserves",
              "type": "u64"
            },
            {
              "name": "post_complete_base_out",
              "type": "u64"
            },
            {
              "name": "post_complete_quote_in",
              "type": "u64"
            },
            {
              "name": "created_at_slot",
              "type": "u64"
            },
            {
              "name": "tax_exempt_creator",
              "type": "pubkey"
            }
          ]
        }
      }
    ]
  },
  "ammidl": {
    "program": "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA",
    "accounts": [
      {
        "name": "Pool",
        "discriminator": [
          241,
          154,
          109,
          4,
          17,
          177,
          109,
          188
        ]
      }
    ],
    "types": [
      {
        "name": "Pool",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "pool_bump",
              "type": "u8"
            },
            {
              "name": "index",
              "type": "u16"
            },
            {
              "name": "creator",
              "type": "pubkey"
            },
            {
              "name": "base_mint",
              "type": "pubkey"
            },
            {
              "name": "quote_mint",
              "type": "pubkey"
            },
            {
              "name": "lp_mint",
              "type": "pubkey"
            },
            {
              "name": "pool_base_token_account",
              "type": "pubkey"
            },
            {
              "name": "pool_quote_token_account",
              "type": "pubkey"
            },
            {
              "name": "lp_supply",
              "docs": [
                "True circulating supply without burns and lock-ups"
              ],
              "type": "u64"
            },
            {
              "name": "coin_creator",
              "type": "pubkey"
            },
            {
              "name": "is_mayhem_mode",
              "type": "bool"
            },
            {
              "name": "is_cashback_coin",
              "type": "bool"
            },
            {
              "name": "virtual_quote_reserves",
              "docs": [
                "For non-boost pools, value is 0, so the behavior is identical to legacy pools."
              ],
              "type": "i128"
            },
            {
              "name": "creator_fee_bps",
              "type": "u64"
            },
            {
              "name": "can_edit_creator_fee",
              "type": "bool"
            },
            {
              "name": "is_holder_reward",
              "type": "bool"
            },
            {
              "name": "protocol_fees",
              "type": "u64"
            },
            {
              "name": "creator_fees",
              "type": "u64"
            }
          ]
        }
      }
    ]
  }
}
