export const SOURCE_PIN="e244b35ba70864c029411e81ed1bbd4dee4d2926";
export const CATALOG={
  "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P": {
    "name": "pump",
    "instructions": [
      {
        "name": "admin_cto",
        "discriminator": [
          125,
          126,
          214,
          134,
          77,
          229,
          188,
          89
        ],
        "accounts": [
          "admin_set_creator_authority",
          "global",
          "mint",
          "quote_mint",
          "quote_token_program",
          "associated_token_program",
          "system_program",
          "bonding_curve",
          "current_creator",
          "current_creator_quote_token_account",
          "creator_vault",
          "creator_vault_quote_token_account",
          "holder_creator_vault",
          "holder_creator_vault_quote_token_account",
          "pump_amm",
          "amm_global_config",
          "pool_authority",
          "pool",
          "pump_amm_event_authority",
          "coin_creator_vault_authority",
          "coin_creator_vault_ata",
          "sharing_config",
          "pump_fees",
          "pump_fees_event_authority",
          "event_authority",
          "program"
        ],
        "fixed": {
          "associated_token_program": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
          "system_program": "11111111111111111111111111111111",
          "pump_amm": "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA",
          "pump_fees": "pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ"
        },
        "args": [
          {
            "name": "is_holder_reward",
            "type": {
              "option": "bool"
            }
          },
          {
            "name": "creator_fee_bps",
            "type": {
              "option": "u64"
            }
          },
          {
            "name": "new_creator",
            "type": {
              "option": "pubkey"
            }
          }
        ]
      },
      {
        "name": "collect_creator_fee",
        "discriminator": [
          20,
          22,
          86,
          123,
          198,
          28,
          219,
          132
        ],
        "accounts": [
          "creator",
          "creator_vault",
          "system_program",
          "event_authority",
          "program"
        ],
        "fixed": {
          "system_program": "11111111111111111111111111111111"
        },
        "args": []
      },
      {
        "name": "collect_creator_fee_v2",
        "discriminator": [
          207,
          17,
          138,
          242,
          4,
          34,
          19,
          56
        ],
        "accounts": [
          "creator",
          "creator_token_account",
          "creator_vault",
          "creator_vault_token_account",
          "quote_mint",
          "quote_token_program",
          "associated_token_program",
          "system_program",
          "event_authority",
          "program"
        ],
        "fixed": {
          "associated_token_program": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
          "system_program": "11111111111111111111111111111111"
        },
        "args": []
      },
      {
        "name": "distribute_creator_fees",
        "discriminator": [
          165,
          114,
          103,
          0,
          121,
          206,
          247,
          81
        ],
        "accounts": [
          "mint",
          "bonding_curve",
          "sharing_config",
          "creator_vault",
          "system_program",
          "event_authority",
          "program"
        ],
        "fixed": {
          "system_program": "11111111111111111111111111111111",
          "program": "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P"
        },
        "args": []
      },
      {
        "name": "distribute_creator_fees_v2",
        "discriminator": [
          255,
          203,
          19,
          79,
          244,
          68,
          8,
          159
        ],
        "accounts": [
          "payer",
          "mint",
          "bonding_curve",
          "sharing_config",
          "creator_vault",
          "system_program",
          "event_authority",
          "program",
          "creator_vault_quote_token_account",
          "quote_mint",
          "quote_token_program",
          "associated_token_program"
        ],
        "fixed": {
          "system_program": "11111111111111111111111111111111",
          "program": "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P",
          "associated_token_program": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        "args": [
          {
            "name": "initialize_ata",
            "type": "bool"
          }
        ]
      },
      {
        "name": "migrate_bonding_curve_creator",
        "discriminator": [
          87,
          124,
          52,
          191,
          52,
          38,
          214,
          232
        ],
        "accounts": [
          "mint",
          "bonding_curve",
          "sharing_config",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": []
      },
      {
        "name": "set_creator",
        "discriminator": [
          254,
          148,
          255,
          112,
          207,
          142,
          170,
          165
        ],
        "accounts": [
          "set_creator_authority",
          "global",
          "mint",
          "metadata",
          "bonding_curve",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": [
          {
            "name": "creator",
            "type": "pubkey"
          }
        ]
      },
      {
        "name": "set_metaplex_creator",
        "discriminator": [
          138,
          96,
          174,
          217,
          48,
          85,
          197,
          246
        ],
        "accounts": [
          "mint",
          "metadata",
          "bonding_curve",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": []
      },
      {
        "name": "sweep_creator_fee",
        "discriminator": [
          32,
          246,
          191,
          52,
          8,
          201,
          73,
          186
        ],
        "accounts": [
          "payer",
          "global",
          "base_mint",
          "quote_mint",
          "quote_token_program",
          "associated_token_program",
          "system_program",
          "bonding_curve",
          "associated_quote_bonding_curve",
          "recipient",
          "associated_quote_recipient",
          "event_authority",
          "program"
        ],
        "fixed": {
          "associated_token_program": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
          "system_program": "11111111111111111111111111111111"
        },
        "args": []
      },
      {
        "name": "update_creator_fee_config",
        "discriminator": [
          61,
          175,
          160,
          249,
          66,
          66,
          136,
          175
        ],
        "accounts": [
          "global",
          "authority",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": [
          {
            "name": "creator_fee_configurable",
            "type": "bool"
          },
          {
            "name": "max_configurable_creator_fee_bps",
            "type": "u64"
          },
          {
            "name": "min_configurable_creator_fee_bps",
            "type": "u64"
          }
        ]
      }
    ],
    "events": [
      {
        "name": "AdminCtoEvent",
        "discriminator": [
          110,
          124,
          226,
          98,
          170,
          255,
          17,
          120
        ]
      },
      {
        "name": "CollectCreatorFeeEvent",
        "discriminator": [
          122,
          2,
          127,
          1,
          14,
          191,
          12,
          175
        ]
      },
      {
        "name": "DistributeCreatorFeesEvent",
        "discriminator": [
          165,
          55,
          129,
          112,
          4,
          179,
          202,
          40
        ]
      },
      {
        "name": "MigrateBondingCurveCreatorEvent",
        "discriminator": [
          155,
          167,
          104,
          220,
          213,
          108,
          243,
          3
        ]
      },
      {
        "name": "SetCreatorEvent",
        "discriminator": [
          237,
          52,
          123,
          37,
          245,
          251,
          72,
          210
        ]
      },
      {
        "name": "SetMetaplexCreatorEvent",
        "discriminator": [
          142,
          203,
          6,
          32,
          127,
          105,
          191,
          162
        ]
      },
      {
        "name": "SweepBondingCurveFeeEvent",
        "discriminator": [
          116,
          43,
          77,
          189,
          17,
          122,
          72,
          43
        ]
      },
      {
        "name": "UpdateCreatorFeeConfigEvent",
        "discriminator": [
          152,
          198,
          124,
          124,
          106,
          246,
          127,
          191
        ]
      }
    ],
    "types": [
      {
        "name": "AdminCtoEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "authority",
              "type": "pubkey"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "bonding_curve",
              "type": "pubkey"
            },
            {
              "name": "old_creator",
              "type": "pubkey"
            },
            {
              "name": "new_creator",
              "type": "pubkey"
            },
            {
              "name": "is_holder_reward",
              "type": "bool"
            },
            {
              "name": "is_cashback_coin",
              "type": "bool"
            },
            {
              "name": "old_creator_fee_bps",
              "type": "u64"
            },
            {
              "name": "new_creator_fee_bps",
              "type": "u64"
            },
            {
              "name": "sharing_config_reset",
              "type": "bool"
            },
            {
              "name": "swept_to_holder_vault",
              "type": "u64"
            },
            {
              "name": "pool_updated",
              "type": "bool"
            }
          ]
        }
      },
      {
        "name": "CollectCreatorFeeEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "creator",
              "type": "pubkey"
            },
            {
              "name": "creator_fee",
              "type": "u64"
            },
            {
              "name": "quote_mint",
              "type": "pubkey"
            }
          ]
        }
      },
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
        "name": "DistributeCreatorFeesEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "bonding_curve",
              "type": "pubkey"
            },
            {
              "name": "sharing_config",
              "type": "pubkey"
            },
            {
              "name": "admin",
              "type": "pubkey"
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
            },
            {
              "name": "distributed",
              "type": "u64"
            },
            {
              "name": "quote_mint",
              "type": "pubkey"
            }
          ]
        }
      },
      {
        "name": "MigrateBondingCurveCreatorEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "bonding_curve",
              "type": "pubkey"
            },
            {
              "name": "sharing_config",
              "type": "pubkey"
            },
            {
              "name": "old_creator",
              "type": "pubkey"
            },
            {
              "name": "new_creator",
              "type": "pubkey"
            }
          ]
        }
      },
      {
        "name": "SetCreatorEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "bonding_curve",
              "type": "pubkey"
            },
            {
              "name": "creator",
              "type": "pubkey"
            }
          ]
        }
      },
      {
        "name": "SetMetaplexCreatorEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "bonding_curve",
              "type": "pubkey"
            },
            {
              "name": "metadata",
              "type": "pubkey"
            },
            {
              "name": "creator",
              "type": "pubkey"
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
        "name": "SweepBondingCurveFeeEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "bonding_curve",
              "type": "pubkey"
            },
            {
              "name": "quote_mint",
              "type": "pubkey"
            },
            {
              "name": "recipient",
              "type": "pubkey"
            },
            {
              "name": "amount",
              "type": "u64"
            },
            {
              "name": "bucket",
              "type": "u8"
            }
          ]
        }
      },
      {
        "name": "UpdateCreatorFeeConfigEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "authority",
              "type": "pubkey"
            },
            {
              "name": "creator_fee_configurable",
              "type": "bool"
            },
            {
              "name": "max_configurable_creator_fee_bps",
              "type": "u64"
            },
            {
              "name": "min_configurable_creator_fee_bps",
              "type": "u64"
            }
          ]
        }
      }
    ]
  },
  "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA": {
    "name": "pump_amm",
    "instructions": [
      {
        "name": "admin_cto_pool",
        "discriminator": [
          45,
          61,
          165,
          151,
          104,
          0,
          49,
          189
        ],
        "accounts": [
          "payer",
          "global_config",
          "pool",
          "pool_authority",
          "system_program",
          "event_authority",
          "program"
        ],
        "fixed": {
          "system_program": "11111111111111111111111111111111"
        },
        "args": [
          {
            "name": "coin_creator",
            "type": "pubkey"
          },
          {
            "name": "is_holder_reward",
            "type": "bool"
          },
          {
            "name": "creator_fee_bps",
            "type": {
              "option": "u64"
            }
          }
        ]
      },
      {
        "name": "collect_coin_creator_fee",
        "discriminator": [
          160,
          57,
          89,
          42,
          181,
          139,
          43,
          66
        ],
        "accounts": [
          "quote_mint",
          "quote_token_program",
          "coin_creator",
          "coin_creator_vault_authority",
          "coin_creator_vault_ata",
          "coin_creator_token_account",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": []
      },
      {
        "name": "migrate_pool_coin_creator",
        "discriminator": [
          208,
          8,
          159,
          4,
          74,
          175,
          16,
          58
        ],
        "accounts": [
          "pool",
          "sharing_config",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": []
      },
      {
        "name": "set_coin_creator",
        "discriminator": [
          210,
          149,
          128,
          45,
          188,
          58,
          78,
          175
        ],
        "accounts": [
          "pool",
          "metadata",
          "bonding_curve",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": []
      },
      {
        "name": "sweep_creator_fee",
        "discriminator": [
          32,
          246,
          191,
          52,
          8,
          201,
          73,
          186
        ],
        "accounts": [
          "payer",
          "global_config",
          "pool",
          "quote_mint",
          "quote_token_program",
          "pool_quote_token_account",
          "recipient",
          "recipient_token_account",
          "system_program",
          "associated_token_program",
          "event_authority",
          "program"
        ],
        "fixed": {
          "system_program": "11111111111111111111111111111111",
          "associated_token_program": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        "args": []
      },
      {
        "name": "transfer_creator_fees_to_pump",
        "discriminator": [
          139,
          52,
          134,
          85,
          228,
          229,
          108,
          241
        ],
        "accounts": [
          "wsol_mint",
          "token_program",
          "system_program",
          "associated_token_program",
          "coin_creator",
          "coin_creator_vault_authority",
          "coin_creator_vault_ata",
          "pump_creator_vault",
          "event_authority",
          "program"
        ],
        "fixed": {
          "system_program": "11111111111111111111111111111111",
          "associated_token_program": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        "args": []
      },
      {
        "name": "transfer_creator_fees_to_pump_v2",
        "discriminator": [
          1,
          33,
          78,
          185,
          33,
          67,
          44,
          92
        ],
        "accounts": [
          "payer",
          "quote_mint",
          "token_program",
          "system_program",
          "associated_token_program",
          "coin_creator",
          "coin_creator_vault_authority",
          "coin_creator_vault_ata",
          "pump_creator_vault",
          "pump_creator_vault_ata",
          "event_authority",
          "program"
        ],
        "fixed": {
          "system_program": "11111111111111111111111111111111",
          "associated_token_program": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        "args": []
      },
      {
        "name": "update_creator_fee_config",
        "discriminator": [
          61,
          175,
          160,
          249,
          66,
          66,
          136,
          175
        ],
        "accounts": [
          "admin",
          "global_config",
          "system_program",
          "event_authority",
          "program"
        ],
        "fixed": {
          "system_program": "11111111111111111111111111111111"
        },
        "args": [
          {
            "name": "creator_fee_configurable",
            "type": "bool"
          },
          {
            "name": "max_configurable_creator_fee_bps",
            "type": "u64"
          }
        ]
      }
    ],
    "events": [
      {
        "name": "AdminCtoPoolEvent",
        "discriminator": [
          47,
          35,
          163,
          249,
          150,
          157,
          147,
          122
        ]
      },
      {
        "name": "CollectCoinCreatorFeeEvent",
        "discriminator": [
          232,
          245,
          194,
          238,
          234,
          218,
          58,
          89
        ]
      },
      {
        "name": "MigratePoolCoinCreatorEvent",
        "discriminator": [
          170,
          221,
          82,
          199,
          147,
          165,
          247,
          46
        ]
      },
      {
        "name": "SetBondingCurveCoinCreatorEvent",
        "discriminator": [
          242,
          231,
          235,
          102,
          65,
          99,
          189,
          211
        ]
      },
      {
        "name": "SetMetaplexCoinCreatorEvent",
        "discriminator": [
          150,
          107,
          199,
          123,
          124,
          207,
          102,
          228
        ]
      },
      {
        "name": "SweepPoolFeeEvent",
        "discriminator": [
          130,
          164,
          36,
          97,
          228,
          130,
          135,
          165
        ]
      },
      {
        "name": "UpdateCreatorFeeConfigEvent",
        "discriminator": [
          152,
          198,
          124,
          124,
          106,
          246,
          127,
          191
        ]
      }
    ],
    "types": [
      {
        "name": "AdminCtoPoolEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "base_mint",
              "type": "pubkey"
            },
            {
              "name": "pool",
              "type": "pubkey"
            },
            {
              "name": "old_coin_creator",
              "type": "pubkey"
            },
            {
              "name": "new_coin_creator",
              "type": "pubkey"
            },
            {
              "name": "is_holder_reward",
              "type": "bool"
            },
            {
              "name": "is_cashback_coin",
              "type": "bool"
            },
            {
              "name": "old_creator_fee_bps",
              "type": "u64"
            },
            {
              "name": "new_creator_fee_bps",
              "type": "u64"
            }
          ]
        }
      },
      {
        "name": "CollectCoinCreatorFeeEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "coin_creator",
              "type": "pubkey"
            },
            {
              "name": "coin_creator_fee",
              "type": "u64"
            },
            {
              "name": "coin_creator_vault_ata",
              "type": "pubkey"
            },
            {
              "name": "coin_creator_token_account",
              "type": "pubkey"
            }
          ]
        }
      },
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
        "name": "MigratePoolCoinCreatorEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "base_mint",
              "type": "pubkey"
            },
            {
              "name": "pool",
              "type": "pubkey"
            },
            {
              "name": "sharing_config",
              "type": "pubkey"
            },
            {
              "name": "old_coin_creator",
              "type": "pubkey"
            },
            {
              "name": "new_coin_creator",
              "type": "pubkey"
            }
          ]
        }
      },
      {
        "name": "SetBondingCurveCoinCreatorEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "base_mint",
              "type": "pubkey"
            },
            {
              "name": "pool",
              "type": "pubkey"
            },
            {
              "name": "bonding_curve",
              "type": "pubkey"
            },
            {
              "name": "coin_creator",
              "type": "pubkey"
            }
          ]
        }
      },
      {
        "name": "SetMetaplexCoinCreatorEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "base_mint",
              "type": "pubkey"
            },
            {
              "name": "pool",
              "type": "pubkey"
            },
            {
              "name": "metadata",
              "type": "pubkey"
            },
            {
              "name": "coin_creator",
              "type": "pubkey"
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
        "name": "SweepPoolFeeEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "pool",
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
              "name": "recipient",
              "type": "pubkey"
            },
            {
              "name": "payer",
              "type": "pubkey"
            },
            {
              "name": "amount",
              "type": "u64"
            },
            {
              "name": "bucket",
              "type": "u8"
            }
          ]
        }
      },
      {
        "name": "UpdateCreatorFeeConfigEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "admin",
              "type": "pubkey"
            },
            {
              "name": "creator_fee_configurable",
              "type": "bool"
            },
            {
              "name": "max_configurable_creator_fee_bps",
              "type": "u64"
            }
          ]
        }
      }
    ]
  },
  "pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ": {
    "name": "pump_fees",
    "instructions": [
      {
        "name": "admin_cto_sharing_config",
        "discriminator": [
          60,
          100,
          144,
          156,
          64,
          138,
          182,
          37
        ],
        "accounts": [
          "pool_authority",
          "authority",
          "global",
          "mint",
          "sharing_config",
          "event_authority",
          "program"
        ],
        "fixed": {
          "program": "pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ"
        },
        "args": [
          {
            "name": "new_admin",
            "type": {
              "option": "pubkey"
            }
          }
        ]
      },
      {
        "name": "crank_donation_fee_pda",
        "discriminator": [
          220,
          10,
          189,
          167,
          169,
          17,
          25,
          69
        ],
        "accounts": [
          "event_authority",
          "program",
          "payer",
          "system_program",
          "token_program",
          "associated_token_program",
          "rent",
          "fee_program_global",
          "donation_fee_pda",
          "quote_mint",
          "donation_fee_pda_ata",
          "donation_relay_program",
          "donation_relay_event_authority",
          "mint_whitelist",
          "epoch_tracker",
          "debouncer",
          "debouncer_ata"
        ],
        "fixed": {
          "program": "pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ",
          "system_program": "11111111111111111111111111111111",
          "token_program": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
          "associated_token_program": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
          "rent": "SysvarRent111111111111111111111111111111111",
          "donation_relay_program": "RLAYHr9TRFcKB2ubYQhspcnXiaGpaVzNQvHytt47RZu"
        },
        "args": []
      },
      {
        "name": "create_fee_sharing_config",
        "discriminator": [
          195,
          78,
          86,
          76,
          111,
          52,
          251,
          213
        ],
        "accounts": [
          "event_authority",
          "program",
          "payer",
          "global",
          "mint",
          "sharing_config",
          "system_program",
          "bonding_curve",
          "pump_program",
          "pump_event_authority",
          "pool",
          "pump_amm_program",
          "pump_amm_event_authority"
        ],
        "fixed": {
          "program": "pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ",
          "system_program": "11111111111111111111111111111111",
          "pump_program": "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P",
          "pump_amm_program": "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA"
        },
        "args": []
      },
      {
        "name": "revoke_fee_sharing_authority",
        "discriminator": [
          18,
          233,
          158,
          39,
          185,
          207,
          58,
          104
        ],
        "accounts": [],
        "fixed": {},
        "args": []
      },
      {
        "name": "transfer_fee_sharing_authority",
        "discriminator": [
          202,
          10,
          75,
          200,
          164,
          34,
          210,
          96
        ],
        "accounts": [],
        "fixed": {},
        "args": []
      },
      {
        "name": "update_fee_shares",
        "discriminator": [
          189,
          13,
          136,
          99,
          187,
          164,
          237,
          35
        ],
        "accounts": [
          "event_authority",
          "program",
          "authority",
          "global",
          "mint",
          "sharing_config",
          "bonding_curve",
          "pump_creator_vault",
          "system_program",
          "pump_program",
          "pump_event_authority",
          "pump_amm_program",
          "amm_event_authority",
          "wsol_mint",
          "token_program",
          "associated_token_program",
          "coin_creator_vault_authority",
          "coin_creator_vault_ata"
        ],
        "fixed": {
          "program": "pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ",
          "system_program": "11111111111111111111111111111111",
          "pump_program": "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P",
          "pump_amm_program": "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA",
          "wsol_mint": "So11111111111111111111111111111111111111112",
          "token_program": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
          "associated_token_program": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        "args": [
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
      },
      {
        "name": "update_fee_shares_v2",
        "discriminator": [
          111,
          251,
          49,
          6,
          78,
          78,
          106,
          18
        ],
        "accounts": [
          "event_authority",
          "program",
          "authority",
          "global",
          "mint",
          "sharing_config",
          "bonding_curve",
          "pump_creator_vault",
          "pump_creator_vault_ata",
          "system_program",
          "pump_program",
          "pump_event_authority",
          "pump_amm_program",
          "amm_event_authority",
          "quote_mint",
          "token_program",
          "associated_token_program",
          "coin_creator_vault_authority",
          "coin_creator_vault_ata"
        ],
        "fixed": {
          "program": "pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ",
          "system_program": "11111111111111111111111111111111",
          "pump_program": "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P",
          "pump_amm_program": "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA",
          "associated_token_program": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        "args": [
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
    ],
    "events": [
      {
        "name": "CreateFeeSharingConfigEvent",
        "discriminator": [
          133,
          105,
          170,
          200,
          184,
          116,
          251,
          88
        ]
      },
      {
        "name": "DonationFeePdaCranked",
        "discriminator": [
          30,
          208,
          107,
          93,
          177,
          0,
          223,
          78
        ]
      },
      {
        "name": "ResetFeeSharingConfigEvent",
        "discriminator": [
          203,
          204,
          151,
          226,
          120,
          55,
          214,
          243
        ]
      },
      {
        "name": "UpdateFeeSharesEvent",
        "discriminator": [
          21,
          186,
          196,
          184,
          91,
          228,
          225,
          203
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
        "name": "CreateFeeSharingConfigEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "bonding_curve",
              "type": "pubkey"
            },
            {
              "name": "pool",
              "type": {
                "option": "pubkey"
              }
            },
            {
              "name": "sharing_config",
              "type": "pubkey"
            },
            {
              "name": "admin",
              "type": "pubkey"
            },
            {
              "name": "initial_shareholders",
              "type": {
                "vec": {
                  "defined": {
                    "name": "Shareholder"
                  }
                }
              }
            },
            {
              "name": "status",
              "type": {
                "defined": {
                  "name": "ConfigStatus"
                }
              }
            }
          ]
        }
      },
      {
        "name": "DonationFeePdaCranked",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "signer",
              "type": "pubkey"
            },
            {
              "name": "donation_fee_pda",
              "type": "pubkey"
            },
            {
              "name": "config_id",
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
              "name": "creator",
              "type": "pubkey"
            },
            {
              "name": "amount",
              "type": "u64"
            }
          ]
        }
      },
      {
        "name": "ResetFeeSharingConfigEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "sharing_config",
              "type": "pubkey"
            },
            {
              "name": "old_admin",
              "type": "pubkey"
            },
            {
              "name": "old_shareholders",
              "type": {
                "vec": {
                  "defined": {
                    "name": "Shareholder"
                  }
                }
              }
            },
            {
              "name": "new_admin",
              "type": "pubkey"
            },
            {
              "name": "new_shareholders",
              "type": {
                "vec": {
                  "defined": {
                    "name": "Shareholder"
                  }
                }
              }
            },
            {
              "name": "old_version",
              "type": "u8"
            },
            {
              "name": "new_version",
              "type": "u8"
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
        "name": "UpdateFeeSharesEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "sharing_config",
              "type": "pubkey"
            },
            {
              "name": "admin",
              "type": "pubkey"
            },
            {
              "name": "new_shareholders",
              "type": {
                "vec": {
                  "defined": {
                    "name": "Shareholder"
                  }
                }
              }
            },
            {
              "name": "version",
              "type": "u8"
            }
          ]
        }
      }
    ]
  }
};
export const LEGACY_PIN='f0ef005c386adeeb783c27fdcc4ddd9d49b255c5';
export const LEGACY_CATALOG={
  "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P": {
    "name": "pump",
    "instructions": [
      {
        "name": "admin_set_creator",
        "discriminator": [
          69,
          25,
          171,
          142,
          57,
          239,
          13,
          4
        ],
        "accounts": [
          "admin_set_creator_authority",
          "global",
          "mint",
          "bonding_curve",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": [
          {
            "name": "creator",
            "type": "pubkey"
          }
        ]
      },
      {
        "name": "collect_creator_fee",
        "discriminator": [
          20,
          22,
          86,
          123,
          198,
          28,
          219,
          132
        ],
        "accounts": [
          "creator",
          "creator_vault",
          "system_program",
          "event_authority",
          "program"
        ],
        "fixed": {
          "system_program": "11111111111111111111111111111111"
        },
        "args": []
      },
      {
        "name": "distribute_creator_fees",
        "discriminator": [
          165,
          114,
          103,
          0,
          121,
          206,
          247,
          81
        ],
        "accounts": [
          "mint",
          "bonding_curve",
          "sharing_config",
          "creator_vault",
          "system_program",
          "event_authority",
          "program"
        ],
        "fixed": {
          "system_program": "11111111111111111111111111111111",
          "program": "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P"
        },
        "args": []
      },
      {
        "name": "migrate_bonding_curve_creator",
        "discriminator": [
          87,
          124,
          52,
          191,
          52,
          38,
          214,
          232
        ],
        "accounts": [
          "mint",
          "bonding_curve",
          "sharing_config",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": []
      },
      {
        "name": "set_creator",
        "discriminator": [
          254,
          148,
          255,
          112,
          207,
          142,
          170,
          165
        ],
        "accounts": [
          "set_creator_authority",
          "global",
          "mint",
          "metadata",
          "bonding_curve",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": [
          {
            "name": "creator",
            "type": "pubkey"
          }
        ]
      },
      {
        "name": "set_metaplex_creator",
        "discriminator": [
          138,
          96,
          174,
          217,
          48,
          85,
          197,
          246
        ],
        "accounts": [
          "mint",
          "metadata",
          "bonding_curve",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": []
      }
    ],
    "events": [
      {
        "name": "AdminSetCreatorEvent",
        "discriminator": [
          64,
          69,
          192,
          104,
          29,
          30,
          25,
          107
        ]
      },
      {
        "name": "CollectCreatorFeeEvent",
        "discriminator": [
          122,
          2,
          127,
          1,
          14,
          191,
          12,
          175
        ]
      },
      {
        "name": "DistributeCreatorFeesEvent",
        "discriminator": [
          165,
          55,
          129,
          112,
          4,
          179,
          202,
          40
        ]
      },
      {
        "name": "MigrateBondingCurveCreatorEvent",
        "discriminator": [
          155,
          167,
          104,
          220,
          213,
          108,
          243,
          3
        ]
      },
      {
        "name": "SetCreatorEvent",
        "discriminator": [
          237,
          52,
          123,
          37,
          245,
          251,
          72,
          210
        ]
      },
      {
        "name": "SetMetaplexCreatorEvent",
        "discriminator": [
          142,
          203,
          6,
          32,
          127,
          105,
          191,
          162
        ]
      }
    ],
    "types": [
      {
        "name": "AdminSetCreatorEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "admin_set_creator_authority",
              "type": "pubkey"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "bonding_curve",
              "type": "pubkey"
            },
            {
              "name": "old_creator",
              "type": "pubkey"
            },
            {
              "name": "new_creator",
              "type": "pubkey"
            }
          ]
        }
      },
      {
        "name": "CollectCreatorFeeEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "creator",
              "type": "pubkey"
            },
            {
              "name": "creator_fee",
              "type": "u64"
            }
          ]
        }
      },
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
        "name": "DistributeCreatorFeesEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "bonding_curve",
              "type": "pubkey"
            },
            {
              "name": "sharing_config",
              "type": "pubkey"
            },
            {
              "name": "admin",
              "type": "pubkey"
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
            },
            {
              "name": "distributed",
              "type": "u64"
            }
          ]
        }
      },
      {
        "name": "MigrateBondingCurveCreatorEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "bonding_curve",
              "type": "pubkey"
            },
            {
              "name": "sharing_config",
              "type": "pubkey"
            },
            {
              "name": "old_creator",
              "type": "pubkey"
            },
            {
              "name": "new_creator",
              "type": "pubkey"
            }
          ]
        }
      },
      {
        "name": "SetCreatorEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "bonding_curve",
              "type": "pubkey"
            },
            {
              "name": "creator",
              "type": "pubkey"
            }
          ]
        }
      },
      {
        "name": "SetMetaplexCreatorEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "bonding_curve",
              "type": "pubkey"
            },
            {
              "name": "metadata",
              "type": "pubkey"
            },
            {
              "name": "creator",
              "type": "pubkey"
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
      }
    ]
  },
  "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA": {
    "name": "amm",
    "instructions": [
      {
        "name": "admin_set_coin_creator",
        "discriminator": [
          242,
          40,
          117,
          145,
          73,
          96,
          105,
          104
        ],
        "accounts": [
          "admin_set_coin_creator_authority",
          "global_config",
          "pool",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": [
          {
            "name": "coin_creator",
            "type": "pubkey"
          }
        ]
      },
      {
        "name": "collect_coin_creator_fee",
        "discriminator": [
          160,
          57,
          89,
          42,
          181,
          139,
          43,
          66
        ],
        "accounts": [
          "quote_mint",
          "quote_token_program",
          "coin_creator",
          "coin_creator_vault_authority",
          "coin_creator_vault_ata",
          "coin_creator_token_account",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": []
      },
      {
        "name": "migrate_pool_coin_creator",
        "discriminator": [
          208,
          8,
          159,
          4,
          74,
          175,
          16,
          58
        ],
        "accounts": [
          "pool",
          "sharing_config",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": []
      },
      {
        "name": "set_coin_creator",
        "discriminator": [
          210,
          149,
          128,
          45,
          188,
          58,
          78,
          175
        ],
        "accounts": [
          "pool",
          "metadata",
          "bonding_curve",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": []
      },
      {
        "name": "transfer_creator_fees_to_pump",
        "discriminator": [
          139,
          52,
          134,
          85,
          228,
          229,
          108,
          241
        ],
        "accounts": [
          "wsol_mint",
          "token_program",
          "system_program",
          "associated_token_program",
          "coin_creator",
          "coin_creator_vault_authority",
          "coin_creator_vault_ata",
          "pump_creator_vault",
          "event_authority",
          "program"
        ],
        "fixed": {
          "system_program": "11111111111111111111111111111111",
          "associated_token_program": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        "args": []
      }
    ],
    "events": [
      {
        "name": "AdminSetCoinCreatorEvent",
        "discriminator": [
          45,
          220,
          93,
          24,
          25,
          97,
          172,
          104
        ]
      },
      {
        "name": "CollectCoinCreatorFeeEvent",
        "discriminator": [
          232,
          245,
          194,
          238,
          234,
          218,
          58,
          89
        ]
      },
      {
        "name": "MigratePoolCoinCreatorEvent",
        "discriminator": [
          170,
          221,
          82,
          199,
          147,
          165,
          247,
          46
        ]
      },
      {
        "name": "SetBondingCurveCoinCreatorEvent",
        "discriminator": [
          242,
          231,
          235,
          102,
          65,
          99,
          189,
          211
        ]
      },
      {
        "name": "SetMetaplexCoinCreatorEvent",
        "discriminator": [
          150,
          107,
          199,
          123,
          124,
          207,
          102,
          228
        ]
      }
    ],
    "types": [
      {
        "name": "AdminSetCoinCreatorEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "admin_set_coin_creator_authority",
              "type": "pubkey"
            },
            {
              "name": "base_mint",
              "type": "pubkey"
            },
            {
              "name": "pool",
              "type": "pubkey"
            },
            {
              "name": "old_coin_creator",
              "type": "pubkey"
            },
            {
              "name": "new_coin_creator",
              "type": "pubkey"
            }
          ]
        }
      },
      {
        "name": "CollectCoinCreatorFeeEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "coin_creator",
              "type": "pubkey"
            },
            {
              "name": "coin_creator_fee",
              "type": "u64"
            },
            {
              "name": "coin_creator_vault_ata",
              "type": "pubkey"
            },
            {
              "name": "coin_creator_token_account",
              "type": "pubkey"
            }
          ]
        }
      },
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
        "name": "MigratePoolCoinCreatorEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "base_mint",
              "type": "pubkey"
            },
            {
              "name": "pool",
              "type": "pubkey"
            },
            {
              "name": "sharing_config",
              "type": "pubkey"
            },
            {
              "name": "old_coin_creator",
              "type": "pubkey"
            },
            {
              "name": "new_coin_creator",
              "type": "pubkey"
            }
          ]
        }
      },
      {
        "name": "SetBondingCurveCoinCreatorEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "base_mint",
              "type": "pubkey"
            },
            {
              "name": "pool",
              "type": "pubkey"
            },
            {
              "name": "bonding_curve",
              "type": "pubkey"
            },
            {
              "name": "coin_creator",
              "type": "pubkey"
            }
          ]
        }
      },
      {
        "name": "SetMetaplexCoinCreatorEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "base_mint",
              "type": "pubkey"
            },
            {
              "name": "pool",
              "type": "pubkey"
            },
            {
              "name": "metadata",
              "type": "pubkey"
            },
            {
              "name": "coin_creator",
              "type": "pubkey"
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
      }
    ]
  },
  "pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ": {
    "name": "fees",
    "instructions": [
      {
        "name": "create_fee_sharing_config",
        "discriminator": [
          195,
          78,
          86,
          76,
          111,
          52,
          251,
          213
        ],
        "accounts": [
          "event_authority",
          "program",
          "payer",
          "global",
          "mint",
          "sharing_config",
          "system_program",
          "bonding_curve",
          "pump_program",
          "pump_event_authority",
          "pool",
          "pump_amm_program",
          "pump_amm_event_authority"
        ],
        "fixed": {
          "program": "pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ",
          "system_program": "11111111111111111111111111111111",
          "pump_program": "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P",
          "pump_amm_program": "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA"
        },
        "args": []
      },
      {
        "name": "reset_fee_sharing_config",
        "discriminator": [
          10,
          2,
          182,
          95,
          16,
          127,
          129,
          186
        ],
        "accounts": [
          "authority",
          "global",
          "new_admin",
          "mint",
          "sharing_config",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": []
      },
      {
        "name": "revoke_fee_sharing_authority",
        "discriminator": [
          18,
          233,
          158,
          39,
          185,
          207,
          58,
          104
        ],
        "accounts": [
          "authority",
          "global",
          "mint",
          "sharing_config",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": []
      },
      {
        "name": "transfer_fee_sharing_authority",
        "discriminator": [
          202,
          10,
          75,
          200,
          164,
          34,
          210,
          96
        ],
        "accounts": [
          "authority",
          "global",
          "mint",
          "sharing_config",
          "new_admin",
          "event_authority",
          "program"
        ],
        "fixed": {},
        "args": []
      },
      {
        "name": "update_fee_shares",
        "discriminator": [
          189,
          13,
          136,
          99,
          187,
          164,
          237,
          35
        ],
        "accounts": [
          "event_authority",
          "program",
          "authority",
          "global",
          "mint",
          "sharing_config",
          "bonding_curve",
          "pump_creator_vault",
          "system_program",
          "pump_program",
          "pump_event_authority",
          "pump_amm_program",
          "amm_event_authority",
          "wsol_mint",
          "token_program",
          "associated_token_program",
          "coin_creator_vault_authority",
          "coin_creator_vault_ata"
        ],
        "fixed": {
          "program": "pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ",
          "system_program": "11111111111111111111111111111111",
          "pump_program": "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P",
          "pump_amm_program": "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA",
          "wsol_mint": "So11111111111111111111111111111111111111112",
          "token_program": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
          "associated_token_program": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        "args": [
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
    ],
    "events": [
      {
        "name": "CreateFeeSharingConfigEvent",
        "discriminator": [
          133,
          105,
          170,
          200,
          184,
          116,
          251,
          88
        ]
      },
      {
        "name": "ResetFeeSharingConfigEvent",
        "discriminator": [
          203,
          204,
          151,
          226,
          120,
          55,
          214,
          243
        ]
      },
      {
        "name": "RevokeFeeSharingAuthorityEvent",
        "discriminator": [
          114,
          23,
          101,
          60,
          14,
          190,
          153,
          62
        ]
      },
      {
        "name": "TransferFeeSharingAuthorityEvent",
        "discriminator": [
          124,
          143,
          198,
          245,
          77,
          184,
          8,
          236
        ]
      },
      {
        "name": "UpdateFeeSharesEvent",
        "discriminator": [
          21,
          186,
          196,
          184,
          91,
          228,
          225,
          203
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
        "name": "CreateFeeSharingConfigEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "bonding_curve",
              "type": "pubkey"
            },
            {
              "name": "pool",
              "type": {
                "option": "pubkey"
              }
            },
            {
              "name": "sharing_config",
              "type": "pubkey"
            },
            {
              "name": "admin",
              "type": "pubkey"
            },
            {
              "name": "initial_shareholders",
              "type": {
                "vec": {
                  "defined": {
                    "name": "Shareholder"
                  }
                }
              }
            },
            {
              "name": "status",
              "type": {
                "defined": {
                  "name": "ConfigStatus"
                }
              }
            }
          ]
        }
      },
      {
        "name": "ResetFeeSharingConfigEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "sharing_config",
              "type": "pubkey"
            },
            {
              "name": "old_admin",
              "type": "pubkey"
            },
            {
              "name": "old_shareholders",
              "type": {
                "vec": {
                  "defined": {
                    "name": "Shareholder"
                  }
                }
              }
            },
            {
              "name": "new_admin",
              "type": "pubkey"
            },
            {
              "name": "new_shareholders",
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
      },
      {
        "name": "RevokeFeeSharingAuthorityEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "sharing_config",
              "type": "pubkey"
            },
            {
              "name": "admin",
              "type": "pubkey"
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
        "name": "TransferFeeSharingAuthorityEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "sharing_config",
              "type": "pubkey"
            },
            {
              "name": "old_admin",
              "type": "pubkey"
            },
            {
              "name": "new_admin",
              "type": "pubkey"
            }
          ]
        }
      },
      {
        "name": "UpdateFeeSharesEvent",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "timestamp",
              "type": "i64"
            },
            {
              "name": "mint",
              "type": "pubkey"
            },
            {
              "name": "sharing_config",
              "type": "pubkey"
            },
            {
              "name": "admin",
              "type": "pubkey"
            },
            {
              "name": "new_shareholders",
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
  }
};
