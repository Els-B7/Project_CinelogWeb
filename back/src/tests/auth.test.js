const bcrypt = require('bcryptjs')

const PEPPER = 'mon_pepper_secret'
const SALT_ROUNDS = 12

describe('password hashing', () => {
    test('hash different du mot de passe original', async () => {
        const password = 'motdepasse123'
        const hash = await bcrypt.hash(password + PEPPER, SALT_ROUNDS)
        expect(hash).not.toBe(password)
    })

    test('verification correcte avec bon mot de passe', async () => {
        const password = 'motdepasse123'
        const hash = await bcrypt.hash(password + PEPPER, SALT_ROUNDS)
        const valid = await bcrypt.compare(password + PEPPER, hash)
        expect(valid).toBe(true)
    })

    test('verification echoue avec mauvais mot de passe', async () => {
        const password = 'motdepasse123'
        const hash = await bcrypt.hash(password + PEPPER, SALT_ROUNDS)
        const valid = await bcrypt.compare('mauvaismdp' + PEPPER, hash)
        expect(valid).toBe(false)
    })

    test('verification echoue sans le pepper', async () => {
        const password = 'motdepasse123'
        const hash = await bcrypt.hash(password + PEPPER, SALT_ROUNDS)
        const valid = await bcrypt.compare(password, hash)
        expect(valid).toBe(false)
    })

    test('deux hash du meme mdp sont differents grace au sel', async () => {
        const password = 'motdepasse123'
        const hash1 = await bcrypt.hash(password + PEPPER, SALT_ROUNDS)
        const hash2 = await bcrypt.hash(password + PEPPER, SALT_ROUNDS)
        expect(hash1).not.toBe(hash2)
    })
})