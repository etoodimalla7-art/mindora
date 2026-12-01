package com.mindora.app

import com.mindora.app.core.network.ApiClient
import com.mindora.app.core.network.ApiModelsMapper
import com.mindora.app.core.network.ChatRequestDto
import com.mindora.app.core.network.CreateMockExamDto
import com.mindora.app.core.network.EducationUpdateDto
import com.mindora.app.core.network.RefreshRequestDto
import com.mindora.app.core.network.RegisterRequestDto
import com.mindora.app.core.network.ReviewCardRequestDto
import com.mindora.app.core.network.SendOtpRequestDto
import com.mindora.app.core.network.SseChatClient
import com.mindora.app.core.network.SseChatEvent
import com.mindora.app.core.network.SubmitAnswerDto
import com.mindora.app.core.network.VerifyOtpRequestDto
import com.mindora.app.core.storage.TokenStorage
import com.mindora.app.data.Flashcard
import com.mindora.app.data.Sm2Engine
import kotlinx.coroutines.test.runTest
import okhttp3.mockwebserver.Dispatcher
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import okhttp3.mockwebserver.RecordedRequest
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import java.util.concurrent.atomic.AtomicInteger

private class E2eTokenStorage(baseUrl: String) : TokenStorage {
    override var accessToken: String? = null
    override var refreshToken: String? = null
    override var userId: String? = null
    override var userEmail: String? = null
    override var apiBaseUrl: String = if (baseUrl.endsWith("/")) baseUrl else "$baseUrl/"

    override fun saveSession(access: String, refresh: String, id: String?, email: String?) {
        accessToken = access
        refreshToken = refresh
        userId = id
        userEmail = email
    }

    override fun clearSession() {
        accessToken = null
        refreshToken = null
        userId = null
        userEmail = null
    }

    override fun hasTokens(): Boolean = !accessToken.isNullOrBlank() && !refreshToken.isNullOrBlank()
}

class EndToEndFlowsTest {

    private lateinit var server: MockWebServer

    @Before
    fun setUp() {
        server = MockWebServer()
        server.start()
    }

    @After
    fun tearDown() {
        server.shutdown()
    }

    @Test
    fun `full student journey E2E register otp onboarding dashboard ai sse exam papers flashcards retry logout`() = runTest {
        val dashboardAttempts = AtomicInteger(0)

        server.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse {
                val path = request.path ?: ""
                val method = request.method ?: "GET"
                return when {
                    path.endsWith("/auth/register") && method == "POST" -> MockResponse()
                        .setResponseCode(200)
                        .setBody(
                            """
                            {
                              "user": {
                                "id": "stu-e2e-1",
                                "email": "amina@mindora.cm",
                                "full_name": "Amina Bello",
                                "preferred_language": "fr",
                                "country_code": "CM",
                                "is_verified": false
                              },
                              "tokens": {
                                "access_token": "acc-e2e-1",
                                "refresh_token": "ref-e2e-1",
                                "token_type": "bearer"
                              }
                            }
                            """.trimIndent()
                        )

                    path.endsWith("/auth/send-otp") && method == "POST" -> MockResponse()
                        .setResponseCode(200)
                        .setBody("""{"status":"sent","message":"OTP sent"}""")

                    path.endsWith("/auth/verify-otp") && method == "POST" -> MockResponse()
                        .setResponseCode(200)
                        .setBody("""{"status":"verified","is_verified":true,"message":"Verified"}""")

                    path.endsWith("/users/me/education") && method == "PUT" -> MockResponse()
                        .setResponseCode(200)
                        .setBody(
                            """
                            {
                              "id": "stu-e2e-1",
                              "email": "amina@mindora.cm",
                              "full_name": "Amina Bello",
                              "preferred_language": "fr",
                              "is_verified": true,
                              "education_profile": {
                                "education_system": "BAC",
                                "level": "Terminale",
                                "program": "C",
                                "subjects": ["Mathématiques", "Physique"]
                              }
                            }
                            """.trimIndent()
                        )

                    path.endsWith("/dashboard") && method == "GET" -> {
                        if (dashboardAttempts.incrementAndGet() == 1) {
                            MockResponse().setResponseCode(503).setBody("""{"detail":"Transient upstream"}""")
                        } else {
                            MockResponse().setResponseCode(200).setBody(
                                """
                                {
                                  "greeting_name": "Amina",
                                  "streak_days": 4,
                                  "readiness_score": 78,
                                  "today_focus": {
                                    "session_id": "sess-1",
                                    "title": "Dérivées & Limites",
                                    "subject": "Mathématiques",
                                    "duration_minutes": 35
                                  },
                                  "weak_topics": [{"subject":"Mathématiques","topic":"Intégrales","mastery":0.42}],
                                  "recent_activity": []
                                }
                                """.trimIndent()
                            )
                        }
                    }

                    path.endsWith("/ai/chat/stream") && method == "POST" -> MockResponse()
                        .setResponseCode(200)
                        .setHeader("Content-Type", "text/event-stream")
                        .setBody(
                            "event: meta\ndata: {\"conversation_id\":\"conv-e2e\"}\n\n" +
                                "event: token\ndata: {\"text\":\"La dérivée de x² est 2x.\"}\n\n" +
                                "event: done\ndata: {\"message_id\":\"msg-e2e\",\"conversation_id\":\"conv-e2e\",\"tools_used\":[]}\n\n"
                        )

                    path.endsWith("/mock-exams") && method == "POST" -> MockResponse()
                        .setResponseCode(200)
                        .setBody(
                            """
                            {
                              "id": "exam-e2e-1",
                              "title": "Bac C Maths",
                              "subject": "Mathématiques",
                              "academic_level": "Terminale",
                              "question_count": 1,
                              "duration_minutes": 30,
                              "difficulty": "medium",
                              "status": "in_progress",
                              "questions": [
                                {
                                  "id": "q-e2e-1",
                                  "position": 1,
                                  "question_type": "mcq",
                                  "prompt": "Quelle est la dérivée de x² ?",
                                  "options": [
                                    {"label": "A", "text": "2x"},
                                    {"label": "B", "text": "x"}
                                  ],
                                  "difficulty": "easy",
                                  "points": 2
                                }
                              ]
                            }
                            """.trimIndent()
                        )

                    path.endsWith("/mock-exams/exam-e2e-1/answer") && method == "POST" -> MockResponse()
                        .setResponseCode(200)
                        .setBody("""{"id":"exam-e2e-1","title":"Bac C Maths","subject":"Mathématiques","status":"in_progress","questions":[]}""")

                    path.endsWith("/mock-exams/exam-e2e-1/submit") && method == "POST" -> MockResponse()
                        .setResponseCode(200)
                        .setBody(
                            """
                            {
                              "id": "exam-e2e-1",
                              "title": "Bac C Maths",
                              "subject": "Mathématiques",
                              "question_count": 1,
                              "duration_minutes": 30,
                              "status": "graded",
                              "score": 100.0,
                              "correct_count": 1,
                              "wrong_count": 0,
                              "skipped_count": 0,
                              "answers": [
                                {
                                  "question_id": "q-e2e-1",
                                  "user_answer": "A",
                                  "is_correct": true,
                                  "points_awarded": 2,
                                  "correct_answer": "A",
                                  "explanation": "d/dx(x^n) = n*x^(n-1)"
                                }
                              ],
                              "topic_breakdown": {"Dérivées": {"total": 1, "correct": 1}}
                            }
                            """.trimIndent()
                        )

                    path.startsWith("/api/v1/papers?") || path.endsWith("/papers") -> MockResponse()
                        .setResponseCode(200)
                        .setBody(
                            """
                            [
                              {
                                "id": "pap-1",
                                "title": "Bac C Mathématiques 2024",
                                "subject": "Mathématiques",
                                "exam_system": "BAC",
                                "exam_level": "Terminale",
                                "exam_year": 2024,
                                "language": "fr",
                                "status": "published",
                                "file_name": "bac-c-2024.pdf",
                                "file_size": 1024,
                                "mime_type": "application/pdf",
                                "download_count": 15
                              }
                            ]
                            """.trimIndent()
                        )

                    path.endsWith("/papers/pap-1/download") -> MockResponse()
                        .setResponseCode(200)
                        .setHeader("Content-Type", "application/pdf")
                        .setBody("%PDF-1.4\n%MINDORA E2E TEST\n")

                    path.contains("/flashcards/decks/deck-1/cards/due") -> MockResponse()
                        .setResponseCode(200)
                        .setBody(
                            """
                            [
                              {
                                "id": "card-1",
                                "deck_id": "deck-1",
                                "front": "Formule d'Euler",
                                "back": "e^(i*pi) + 1 = 0",
                                "ease_factor": 2.5,
                                "interval_days": 0,
                                "repetitions": 0
                              }
                            ]
                            """.trimIndent()
                        )

                    path.endsWith("/flashcards/cards/card-1/review") -> MockResponse()
                        .setResponseCode(200)
                        .setBody(
                            """
                            {
                              "card_id": "card-1",
                              "ease_factor": 2.6,
                              "interval_days": 1,
                              "repetitions": 1,
                              "next_review_at": "2026-11-30T10:00:00Z"
                            }
                            """.trimIndent()
                        )

                    path.endsWith("/progress/me") && method == "GET" -> MockResponse()
                        .setResponseCode(200)
                        .setBody("""{"user_id":"stu-e2e-1","current_streak":4,"longest_streak":6,"total_xp":210,"total_minutes":140,"sessions_completed":5,"flashcards_reviewed":22,"exams_completed":1,"readiness_score":78}""")

                    path.contains("/progress/history") && method == "GET" -> MockResponse()
                        .setResponseCode(200)
                        .setBody("""{"days":30,"current_streak":4,"longest_streak":6,"active_days":4,"heatmap":[{"date":"2026-11-30","minutes":35,"sessions":1,"flashcards":5,"exams":0,"activity_level":3}]}""")

                    path.endsWith("/progress/recommendation") && method == "GET" -> MockResponse()
                        .setResponseCode(200)
                        .setBody("""{"action_type":"mock_exam","subject":"Mathématiques","topic":"Intégrales","title":"Examen ciblé Intégrales","reason":"Renforcer un chapitre fragile","estimated_minutes":20,"deep_link":"/mock-exams"}""")

                    path.endsWith("/ai/conversations/conv-e2e") && method == "DELETE" -> MockResponse().setResponseCode(204)

                    path.endsWith("/study-groups/grp-e2e/leave") && method == "POST" -> MockResponse().setResponseCode(204)

                    path.endsWith("/auth/logout") && method == "POST" -> MockResponse().setResponseCode(204)

                    else -> MockResponse().setResponseCode(404).setBody("""{"detail":"Unhandled $method $path"}""")
                }
            }
        }

        val baseUrl = server.url("/api/v1/").toString()
        val storage = E2eTokenStorage(baseUrl)
        val client = ApiClient(storage, retryBackoffMs = 5L) {}
        val api = client.api

        // 1. Register + store tokens
        val reg = api.register(RegisterRequestDto("amina@mindora.cm", "MindoraStudent2026!", "Amina Bello", "fr", "CM"))
        storage.saveSession(reg.tokens.accessToken, reg.tokens.refreshToken, reg.user.id, reg.user.email)
        assertTrue(storage.hasTokens())

        // 2. OTP send + verify
        assertEquals("sent", api.sendOtp(SendOtpRequestDto("amina@mindora.cm")).status)
        assertTrue(api.verifyOtp(VerifyOtpRequestDto("amina@mindora.cm", "123456")).isVerified)

        // 3. Onboarding education profile update
        val updatedUser = api.updateEducation(
            EducationUpdateDto(
                educationSystem = "BAC",
                level = "Terminale",
                program = "C",
                subjects = listOf("Mathématiques", "Physique")
            )
        )
        assertEquals("BAC", updatedUser.educationProfile?.educationSystem)

        // 4. Dashboard load with automatic retry on transient HTTP 503
        val dash = api.getDashboard()
        assertEquals(2, dashboardAttempts.get())
        assertEquals(4, dash.streakDays)
        assertEquals(78, dash.readinessScore)

        // 5. AI Tutor SSE streaming
        val sse = SseChatClient(client.okHttpClient, storage)
        val events = mutableListOf<SseChatEvent>()
        sse.streamChat(ChatRequestDto(message = "Explique la dérivée de x²")) { events.add(it) }
        assertTrue(events.any { it is SseChatEvent.Token && it.text.contains("2x") })
        assertTrue(events.any { it is SseChatEvent.Done && it.messageId == "msg-e2e" })

        // 6. Mock Exam create -> answer -> server grading
        val examDto = api.createMockExam(CreateMockExamDto("Bac C Maths", "Mathématiques", "Terminale", 1, 30))
        val preSubmit = ApiModelsMapper.toMockExamDetail(examDto)
        assertFalse(preSubmit.isGraded)
        assertNull(preSubmit.questions.first().correctAnswer)

        api.submitExamAnswer(examDto.id, SubmitAnswerDto("q-e2e-1", "A", 12))
        val resultsDto = api.submitMockExam(examDto.id)
        val graded = ApiModelsMapper.applyResults(preSubmit, resultsDto)
        assertTrue(graded.isGraded)
        assertEquals(100.0, graded.score ?: 0.0, 0.01)
        assertEquals("A", graded.questions.first().correctAnswer)

        // 7. Past papers browse & PDF download
        val papers = api.listPapers(examSystem = "BAC")
        assertEquals(1, papers.size)
        val pdfBytes = api.downloadPaper(papers.first().id).bytes()
        assertTrue(pdfBytes.decodeToString().startsWith("%PDF-1.4"))

        // 8. Flashcards SM-2 review
        val due = api.getDueCards("deck-1")
        assertEquals(1, due.size)
        val localNext = Sm2Engine.update(
            Flashcard(
                id = due.first().id,
                deckId = due.first().deckId,
                front = due.first().front,
                back = due.first().back,
                easeFactor = due.first().easeFactor,
                intervalDays = due.first().intervalDays,
                repetitions = due.first().repetitions,
                nextReviewAtMillis = 1_700_000_000_000L
            ),
            quality = 5
        )
        assertEquals(1, localNext.intervalDays)
        val reviewed = api.reviewCard("card-1", ReviewCardRequestDto(quality = 5))
        assertEquals(1, reviewed.repetitions)

        // 8b. Progress analytics, AI delete & study group leave
        val progMe = api.getProgressMe()
        assertEquals(210, progMe.totalXp)
        assertEquals(3, api.getProgressHistory(30).heatmap.first().activityLevel)
        assertEquals("/mock-exams", api.getProgressRecommendation().deepLink)
        assertEquals(204, api.deleteAiConversation("conv-e2e").code())
        assertEquals(204, api.leaveStudyGroup("grp-e2e").code())

        // 9. Logout & clear encrypted token storage
        val logoutResp = api.logout(RefreshRequestDto(storage.refreshToken!!))
        assertEquals(204, logoutResp.code())
        storage.clearSession()
        assertFalse(storage.hasTokens())
    }
}
