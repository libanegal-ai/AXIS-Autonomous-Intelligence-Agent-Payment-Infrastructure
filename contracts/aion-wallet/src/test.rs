use super::*;
use soroban_sdk::testutils::{Address as _, Ledger};

#[test]
fn policy_is_enforced() {
    let e = Env::default();
    e.mock_all_auths();
    let (owner, agent, shop) = (Address::generate(&e), Address::generate(&e), Address::generate(&e));
    let token = e.register_stellar_asset_contract_v2(owner.clone()).address();
    let id = e.register(AionWallet, (&owner, &agent, &token, 100_i128));
    token::StellarAssetClient::new(&e, &token).mint(&id, &1000);
    let w = AionWalletClient::new(&e, &id);

    assert_eq!(w.try_pay(&shop, &10), Err(Ok(Error::NotAllowed)));
    w.set_merchant(&shop, &true);
    assert_eq!(w.pay(&shop, &60), 60);
    assert_eq!(w.try_pay(&shop, &41), Err(Ok(Error::OverLimit)));
    w.set_frozen(&true);
    assert_eq!(w.try_pay(&shop, &1), Err(Ok(Error::Frozen)));
    w.set_frozen(&false);
    e.ledger().with_mut(|l| l.timestamp += 86_400);
    assert_eq!(w.pay(&shop, &100), 100);
    assert_eq!(token::Client::new(&e, &token).balance(&shop), 160);
}
