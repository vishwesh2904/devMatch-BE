# DevMatch APIs

authRouter
- POST /signup
- POST/login
- post/logout

profileRouter
- GET/profileview
- patch/profile/edit
- PATCH/profile/passwprd

connectionRequestRouter
 - POST /request/send/intrested/:userId
 - POST /request/send/ignored/:userId
 - POST /request/review/accepted/:userId
 - POST /request/review/rejected/:userId

userRouter
 - GET /connection
 - GET /request/recived
 - GET/feed- Gets you the profile of other user on platform

    Status: ignore , intrested, accepeted , rejected