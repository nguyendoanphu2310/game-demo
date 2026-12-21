import * as jose from 'jose'

export const generateToken = (payload: any, SECRET: string): Promise<string> => {
    const secret = new TextEncoder().encode(
        SECRET,
    )
    const alg = 'HS256'
    const jwt = new jose.SignJWT(payload).setProtectedHeader({ alg })
        .setIssuedAt()
        //   .setIssuer('urn:example:issuer')
        //   .setAudience('urn:example:audience')
        .setExpirationTime('24h').sign(secret);
    return jwt;
};

export const generateRefreshToken = (payload: any, REFRESH_TOKEN_SECRET: string): Promise<string> => {

    const secret = new TextEncoder().encode(
        REFRESH_TOKEN_SECRET,
    )
    const alg = 'HS256'
    const jwt = new jose.SignJWT(payload).setProtectedHeader({ alg })
        .setIssuedAt()
        //   .setIssuer('urn:example:issuer')
        //   .setAudience('urn:example:audience')
        .setExpirationTime('7d').sign(secret);
    return jwt;
};

export const verifyToken = async (jwt: string, SECRET: string): Promise<{ payload: jose.JWTPayload, protectedHeader: any }> => {
    const secret = new TextEncoder().encode(
        SECRET,
    )

    const { payload, protectedHeader } = await jose.jwtVerify(jwt, secret, {
        // issuer: 'urn:example:issuer',
        // audience: 'urn:example:audience',
    })

    // console.log(jwt.decode(token));
    return { payload, protectedHeader }
};