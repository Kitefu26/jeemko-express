## Backend

- Node.js 24 LTS
- NestJS 12
- TypeScript
- ESM / NodeNext
- PostgreSQL
- TypeORM
- `synchronize: false`

### Authentification

- Authentification par numéro de téléphone + mot de passe
- Mots de passe hashés avec Argon2
- Access Token JWT : 15 minutes
- Refresh Token JWT : 7 jours
- Refresh Tokens stockés sous forme de hash Argon2 dans PostgreSQL
- Rotation du Refresh Token lors de `/auth/refresh`
- Révocation du Refresh Token lors de `/auth/logout`
- Routes protégées avec Passport + `JwtStrategy` + `JwtAuthGuard`
- Rôles : CLIENT, DRIVER, ADMIN