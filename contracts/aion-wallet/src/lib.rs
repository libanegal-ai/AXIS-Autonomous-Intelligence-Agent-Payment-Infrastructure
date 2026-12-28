#![no_std]
use soroban_sdk::{contract, contracterror, contractimpl, contracttype, token, Address, Env};

#[contracttype]
#[derive(Clone)]
pub enum Key { Owner, Agent, Token, Limit, Frozen, Spent(u64), Merchant(Address) }

#[contracterror]
#[derive(Copy, Clone, Debug, PartialEq)]
#[repr(u32)]
pub enum Error { Frozen = 1, BadAmount = 2, NotAllowed = 3, OverLimit = 4 }

/// Policy wallet: the agent can pay only approved merchants, within a daily limit.
#[contract]
pub struct AionWallet;

fn get<T: soroban_sdk::TryFromVal<Env, soroban_sdk::Val>>(e: &Env, k: Key) -> T {
    e.storage().instance().get(&k).unwrap()
}
fn owner_auth(e: &Env) {
    get::<Address>(e, Key::Owner).require_auth();
}

#[contractimpl]
impl AionWallet {
    pub fn __constructor(e: Env, owner: Address, agent: Address, token: Address, limit: i128) {
        assert!(limit >= 0);
        let s = e.storage().instance();
        s.set(&Key::Owner, &owner);
        s.set(&Key::Agent, &agent);
        s.set(&Key::Token, &token);
        s.set(&Key::Limit, &limit);
        s.set(&Key::Frozen, &false);
    }

    pub fn set_merchant(e: Env, merchant: Address, allowed: bool) {
        owner_auth(&e);
        e.storage().persistent().set(&Key::Merchant(merchant), &allowed);
    }

    pub fn set_limit(e: Env, limit: i128) {
        owner_auth(&e);
        assert!(limit >= 0);
        e.storage().instance().set(&Key::Limit, &limit);
    }

    pub fn set_frozen(e: Env, frozen: bool) {
        owner_auth(&e);
        e.storage().instance().set(&Key::Frozen, &frozen);
    }

    pub fn withdraw(e: Env, amount: i128) {
        owner_auth(&e);
        let owner: Address = get(&e, Key::Owner);
        token::Client::new(&e, &get(&e, Key::Token))
            .transfer(&e.current_contract_address(), &owner, &amount);
    }

    pub fn pay(e: Env, merchant: Address, amount: i128) -> Result<i128, Error> {
        get::<Address>(&e, Key::Agent).require_auth();
        if get::<bool>(&e, Key::Frozen) { return Err(Error::Frozen); }
        if amount <= 0 { return Err(Error::BadAmount); }
        let ok: bool = e.storage().persistent()
            .get(&Key::Merchant(merchant.clone())).unwrap_or(false);
        if !ok { return Err(Error::NotAllowed); }

        let day = Key::Spent(e.ledger().timestamp() / 86_400);
        let spent: i128 = e.storage().temporary().get(&day).unwrap_or(0);
        let total = spent.checked_add(amount).ok_or(Error::OverLimit)?;
        if total > get::<i128>(&e, Key::Limit) { return Err(Error::OverLimit); }
        e.storage().temporary().set(&day, &total);
        // keep the day's counter alive for longer than 24h (~5s ledgers)
        e.storage().temporary().extend_ttl(&day, 20_000, 20_000);

        token::Client::new(&e, &get(&e, Key::Token))
            .transfer(&e.current_contract_address(), &merchant, &amount);
        Ok(total)
    }
}

#[cfg(test)]
mod test;
