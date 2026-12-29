export type SuccessRes = {

}

export type ErrorRes = {
    statusCode: number;
    payload?:Object;
    msg?:string
}

export const SCHEMA = {
    ErrorSchema: 'res-error'
}