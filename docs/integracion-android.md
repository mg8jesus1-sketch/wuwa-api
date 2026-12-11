# Integración con Android (Retrofit + Gson)

Guía para consumir `wuwa-api` desde la app **WuWaCompanion**. Todos los ejemplos usan las rutas y campos reales de esta API (ver el [README](../README.md)).

## 1. BASE_URL

| Dónde corre la app | BASE_URL |
| --- | --- |
| Emulador de Android Studio | `http://10.0.2.2:3000/api/` |
| Móvil físico en la misma Wi-Fi | `http://<IP-de-tu-PC>:3000/api/` |

La URL debe terminar en `/`. Como el servidor local usa HTTP sin TLS, la app necesita permitir tráfico en texto claro en desarrollo, por ejemplo con `android:usesCleartextTraffic="true"` en el manifest de la variante debug o con un `network_security_config`.

## 2. Probar con curl

```bash
# Estado
curl http://localhost:3000/api/health
# {"status":"ok","version":"1.0.0"}

# Lista con filtros
curl "http://localhost:3000/api/resonators?attribute=Aero&rarity=5"
# {"count":8,"results":[{"id":"ciaccona","name":"Ciaccona", ...}, ...]}

# Detalle
curl http://localhost:3000/api/resonators/jiyan

# Registro
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"rover","email":"rover@example.com","password":"secreto1"}'
# 201 {"token":"eyJ...","user":{"id":"...","username":"rover","email":"rover@example.com","createdAt":"..."}}

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"rover@example.com","password":"secreto1"}'

# Favoritos (con el token recibido)
TOKEN=eyJ...
curl -X PUT    -H "Authorization: Bearer $TOKEN" http://localhost:3000/api/me/favorites/jiyan
curl           -H "Authorization: Bearer $TOKEN" http://localhost:3000/api/me/favorites
curl -X DELETE -H "Authorization: Bearer $TOKEN" http://localhost:3000/api/me/favorites/jiyan

# Error
curl http://localhost:3000/api/resonators/no-existe
# 404 {"error":{"code":"NOT_FOUND","message":"Resonador no encontrado"}}
```

## 3. DTO (paquete `data/remote/dto`)

```kotlin
data class ListResponseDto<T>(
    val count: Int,
    val results: List<T>
)

data class ResonatorDto(
    val id: String,
    val name: String,
    val attribute: String,
    val weapon: String,
    val rarity: Int,
    @SerializedName("class") val resonatorClass: String?,
    val birthday: String?,
    val quote: String?,
    val description: String?,
    val imageUrl: String?,
    val skills: List<SkillDto> = emptyList(),
    val version: String?
)

data class SkillDto(val name: String, val type: String, val description: String)

data class WeaponDto(
    val id: String,
    val name: String,
    val type: String,
    val rarity: Int,
    val description: String?,
    val imageUrl: String?,
    val stats: WeaponStatsDto?,
    val availability: String?,
    val signatureResonator: String?,
    val version: String?
)

data class WeaponStatsDto(
    val baseAtk: Int?,
    val maxAtk: Int?,
    val subStat: String?,
    val subStatValue: Double?
)

data class EchoDto(
    val id: String,
    val name: String,
    val type: String?,
    val rarity: Int,
    val description: String?,
    val imageUrl: String?,
    val stats: EchoStatsDto?,
    val effects: Map<String, String>?,   // claves como "2piece", "4piece"
    val version: String?
)

data class EchoStatsDto(val hp: Int?, val atk: Int?, val def: Int?)

data class AttributeDto(
    val id: String,
    val name: String,
    val description: String?,
    val color: String?,          // "#4DFFB8"
    val imageUrl: String?,
    val strengths: List<String> = emptyList(),
    val weaknesses: List<String> = emptyList(),
    val resonators: List<String> = emptyList()
)

data class RegisterRequestDto(val username: String, val email: String, val password: String)
data class LoginRequestDto(val email: String, val password: String)
data class AuthResponseDto(val token: String, val user: UserDto)
data class UserDto(val id: String, val username: String, val email: String, val createdAt: String)

data class ErrorResponseDto(val error: ErrorBodyDto)
data class ErrorBodyDto(val code: String, val message: String)
```

Gson no respeta los valores por defecto de Kotlin cuando falta un campo, así que conviene tratar las listas como anulables (`List<...>?`) o mapear `null` a lista vacía al convertir el DTO al modelo.

## 4. Interfaz Retrofit (paquete `data/remote`)

```kotlin
interface WuWaApiService {

    @GET("resonators")
    suspend fun getResonators(
        @Query("search") search: String? = null,
        @Query("attribute") attribute: String? = null,
        @Query("weapon") weapon: String? = null,
        @Query("rarity") rarity: Int? = null
    ): ListResponseDto<ResonatorDto>

    @GET("resonators/{id}")
    suspend fun getResonator(@Path("id") id: String): ResonatorDto

    @GET("weapons")
    suspend fun getWeapons(
        @Query("search") search: String? = null,
        @Query("type") type: String? = null,
        @Query("rarity") rarity: Int? = null
    ): ListResponseDto<WeaponDto>

    @GET("weapons/{id}")
    suspend fun getWeapon(@Path("id") id: String): WeaponDto

    @GET("echoes")
    suspend fun getEchoes(
        @Query("search") search: String? = null,
        @Query("rarity") rarity: Int? = null
    ): ListResponseDto<EchoDto>

    @GET("echoes/{id}")
    suspend fun getEcho(@Path("id") id: String): EchoDto

    @GET("attributes")
    suspend fun getAttributes(): ListResponseDto<AttributeDto>

    @POST("auth/register")
    suspend fun register(@Body body: RegisterRequestDto): AuthResponseDto

    @POST("auth/login")
    suspend fun login(@Body body: LoginRequestDto): AuthResponseDto

    @GET("auth/me")
    suspend fun me(): UserDto

    @GET("me/favorites")
    suspend fun getFavorites(): ListResponseDto<ResonatorDto>

    @PUT("me/favorites/{id}")
    suspend fun addFavorite(@Path("id") resonatorId: String): ListResponseDto<ResonatorDto>

    @DELETE("me/favorites/{id}")
    suspend fun removeFavorite(@Path("id") resonatorId: String): ListResponseDto<ResonatorDto>
}
```

Los parámetros `null` no se envían, así que un mismo método sirve para listar todo o filtrar.

## 5. Token en cada petición (OkHttp)

```kotlin
class AuthInterceptor(private val tokenProvider: () -> String?) : Interceptor {
    override fun intercept(chain: Interceptor.Chain): Response {
        val token = tokenProvider()
        val request = if (token.isNullOrBlank()) chain.request()
        else chain.request().newBuilder()
            .header("Authorization", "Bearer $token")
            .build()
        return chain.proceed(request)
    }
}
```

El token se guarda con DataStore tras el login o el registro. Si una petición protegida devuelve `401 UNAUTHORIZED`, el token caducó y la app debe volver a la pantalla de login.

## 6. Leer los errores

```kotlin
fun HttpException.apiErrorMessage(gson: Gson): String =
    runCatching {
        gson.fromJson(response()?.errorBody()?.charStream(), ErrorResponseDto::class.java).error.message
    }.getOrNull() ?: "Error HTTP ${code()}"
```

| HTTP | `code` | Cuándo |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Datos de registro o login no válidos |
| 400 | `INVALID_JSON` | Cuerpo mal formado |
| 401 | `INVALID_CREDENTIALS` | Correo o contraseña incorrectos |
| 401 | `UNAUTHORIZED` | Falta el token, no es válido o caducó |
| 404 | `NOT_FOUND` | El `id` no existe |
| 404 | `ROUTE_NOT_FOUND` | La ruta no existe |
| 409 | `EMAIL_TAKEN` / `USERNAME_TAKEN` | Registro duplicado |
| 500 | `INTERNAL_ERROR` | Error del servidor |

Una `IOException` (servidor apagado, sin red, BASE_URL incorrecta) no tiene cuerpo JSON y debe mostrarse como error de conexión con un botón de reintentar.
